import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { ClassDao } from '../../dao/classDao.js';
import AcademicCalendarDao from '../../dao/academicCalendarDao.js';
import getCurrentDate from '../currentDate/getCurrentDate.js';
import Result from '../../models/result.js';
import ShareMessage from '../../models/shareMessages.js';
import { str2term } from '../../services/termUtils.js';
import { rooms } from '../../memoryStore/rooms.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get root directory of the project
const rootDir = path.resolve(__dirname, '../../..');
const backendDir = path.join(rootDir, 'backend');

const scriptPath = path.join(backendDir, 'scripts', 'class_schedule_parser.exe');

// Buffer file for the PDF to be read by the executable
let tempDir = null;
let inputPDFPath = null;

function createInputFile() {
    tempDir = path.join(__dirname, 'temp');
    if (!fs.existsSync(tempDir)) 
        fs.mkdirSync(tempDir, { recursive: true });
    if (!fs.existsSync(tempDir)) 
        throw new Error(ShareMessage.SERVER_ERROR);
    inputPDFPath = path.join(tempDir, 'courses.pdf');
    fs.writeFileSync(inputPDFPath, ''); // Create empty file
}

function cleanInputFile() {
    if (null != tempDir && fs.existsSync(tempDir)) 
        fs.rmdirSync(tempDir, { recursive: true });
}

function requestIsValid(req) {
    const subjects = req.body.subjects ? JSON.parse(req.body.subjects) : [];
    return {
        valid: req.file && req.file.mimetype === 'application/pdf' && Array.isArray(subjects) && req.file.buffer,
        subjects: subjects
    };
}

async function executeParser() {
    return new Promise((resolve, reject) => {
        // 1. Spawn the parser process
        const process = spawn(scriptPath, [inputPDFPath]);

        let stdout = '';
        let stderr = '';

        // 2. Capture output and errors
        process.stdout.on('data', (data) => {
            stdout += data.toString();
        });
        process.stderr.on('data', (data) => {
            stderr += data.toString();
        });

        // 3. Handle process completion
        process.on('close', (code) => {
            if (code !== 0) {
                console.error(`Executable exited with code ${code}: ${stderr}`);
                return reject(new Error('Failed to parse PDF'));
            }

            // 4. Parse the JSON output to get the classes to import
            const parsedData = JSON.parse(stdout);
            resolve(parsedData);
        });
    });
}

export async function importClassSchedule(req, res) {
    const { valid, subjects } = requestIsValid(req);
    if (!valid) return Result.failure(res, 400, ShareMessage.INVALID_REQUEST);
    
    try {
        // PDF file info
        const file = req.file;
        // (Shape of data in "file" variable)
        // file = {
        //   fieldname: "file",
        //   originalname: "document.pdf",
        //   encoding: "7bit",
        //   mimetype: "application/pdf",
        //   buffer: <Buffer 25 50 44 46 ...>, // raw binary contents of the file
        //   size: 48293
        // };

        // 1. Prepare a temporary directory for the PDF buffer
        createInputFile();

        // 2. Insert the PDF buffer into the file
        fs.writeFileSync(inputPDFPath, file.buffer);

        // 3. Execute the parser and get the parsed classes
        const parsedData = await executeParser();
        if (!Array.isArray(parsedData) || parsedData.length === 0)
            return Result.failure(res, 400, ShareMessage.INVALID_REQUEST);

        // 4. Check if registration is open for the term
        const term = str2term(parsedData[0]);
        if (await isRegistrationOpen(term)) 
            return Result.failure(res, 400, 'Registration is already open for the term');

        // 5. Transform the input classes to match ClassModel schema
        const transformedClasses = transformedImportClasses(parsedData[1], term, subjects);

        // 6. Insert or update the classes into the database
        const insertResult = await ClassDao.importClassSchedule(transformedClasses);
        if (!insertResult.success)
            return Result.failure(res, insertResult.code || 500, insertResult.message || 'Failed to import class schedule');
        return Result.success(res);
    } finally {
        // Clean up the temporary file
        cleanInputFile();
    }
}


/* --- Helper Functions */


/**
 * Convert the input classes to match the ClassModel schema.
 * @param {Array<Object>} classes Classes to transform
 * @param {Object} term Term object { semester: string, semesterOrder: number, year: number }
 * @param {Array<string>} subjects Array of subjects to import (e.g., ["CSE", "AMS", "PSY",...])
 * @returns {Array<Object>} Transformed classes
 */
function transformedImportClasses(classes, term, subjects) { 
    /**
        Sample input classes array:
        [
            {
                "dept": "AAS",
                "number": "110",
                "sections": [
                    {
                        "class_number": "85429",
                        "component": "LEC",
                        "section": "01",
                        "days_time": "TR 12:30-01:50PM",
                        "start_date": "25-AUG-2025",
                        "end_date": "18-DEC-2025",
                        "building": "FREY HALL",
                        "room": "205",
                        "instructor": "Aruna Sharma"
                    }
                ]
            },
            {
                "dept": "AAS",
                "number": "459",
                "sections": [
                    {
                        "class_number": "92126",
                        "component": "TUT",
                        "section": "T02",
                        "days_time": "APPT TBA",
                        "start_date": "25-AUG-2025",
                        "end_date": "18-DEC-2025",
                        "building": "TBA",
                        "room": "TBA",
                        "instructor": "Agnes He"
                    },
                    {
                        "class_number": "87259",
                        "component": "TUT",
                        "section": "T03",
                        "days_time": "APPT TBA",
                        "start_date": "25-AUG-2025",
                        "end_date": "18-DEC-2025",
                        "building": "TBA",
                        "room": "TBA",
                        "instructor": "Hongkyung Kim"
                    },
                    {
                        "class_number": "86716",
                        "component": "TUT",
                        "section": "T04",
                        "days_time": "APPT TBA",
                        "start_date": "25-AUG-2025",
                        "end_date": "18-DEC-2025",
                        "building": "TBA",
                        "room": "TBA",
                        "instructor": "S.N. Sridhar"
                    }
                ]
            }
        ]
    */
    const DEFAULT_ROOM_CAPACITY = 20;
    const subjectsSet = new Set(subjects);
    const transformedClasses = [];
    for (const cls of classes) {
        if (0 === subjectsSet.size || subjectsSet.has(cls.dept)) { // If subjects is empty, import all classes
            for (let i = 0; i < cls.sections.length; i++) {
                const section = cls.sections[i];
                let capacity = DEFAULT_ROOM_CAPACITY;
                if (section.building && section.room && !isNaN(Number.parseInt(section.room, 10))) {
                    const roomInfo = rooms.find(r => r.building === section.building && r.room === Number.parseInt(section.room, 10));
                    if (roomInfo) 
                        capacity = roomInfo.capacity;
                }

                const transformedClass = classWrapper(section, term, cls.dept, Number.parseInt(cls.number, 10), capacity);
            
                if (section.component === 'LEC') {
                    // Extract lab/rec if it is lecture
                    const [labs, nextIndex] = extractAssociatedLabs(cls.sections, term, transformedClass.course.subject, transformedClass.course.courseNum, transformedClass.section, DEFAULT_ROOM_CAPACITY, i);
                    if (labs.length > 0) {
                        transformedClass.hasLab = true;
                        transformedClasses.push(transformedClass, ...labs);
                        i = nextIndex;
                    } else {
                        transformedClasses.push(transformedClass);
                    }
                } else {
                    transformedClasses.push(transformedClass);
                }
            }
        }
    }

    return transformedClasses;
}

function extractAssociatedLabs(sections, term, subject, courseNum, lectureSection, defaultCapacity, startIndex) {
    const labs = [];
    let i = startIndex + 1;
    while (i < sections.length) {
        const section = sections[i];
        let capacity = defaultCapacity;
        if (section.building && section.room && !isNaN(Number.parseInt(section.room, 10))) {
            const roomInfo = rooms.find(r => r.building === section.building && r.room === Number.parseInt(section.room, 10));
            if (roomInfo) 
                capacity = roomInfo.capacity;
        }
        if (section.component === 'LAB' || section.component === 'REC') {
            const lab = classWrapper(section, term, subject, courseNum, capacity);
            lab.parentClassSection = lectureSection;
            labs.push(lab);
        } else {
            break;
        }
        i++;
    }
    return [labs, i-1];
}

function classWrapper(section, term, subject, courseNum, capacity) {
    return {
        course: {
            subject: subject,
            courseNum: courseNum,
        },
        term: {
            semester: term.semester,
            semesterOrder: term.semesterOrder,
            year: term.year
        },
        classNum: Number.parseInt(section.class_number, 10) || null,
        component: section.component,
        section: section.section,
        ...parseImportClassDayTime(section.days_time),
        startDate: parseImportClassDate(section.start_date),
        endDate: parseImportClassDate(section.end_date),
        building: section.building,
        location: {
            room: section.room,
            building: section.building
        },
        instructors: section.instructor.split(';').map(name => name.trim()),
        enrolledCapacity: capacity,
        waitlistCapacity: Math.ceil(capacity / 5),   // 20% of enrolled capacity
    };
}

/**
 * Check if registration is open for the given term.
 * @param {Object} term Term object { semester: string, semesterOrder: number, year: number } 
 * @returns {Promise<boolean>} - Whether registration is open
 */
async function isRegistrationOpen(term) {
    let lastTerm = { ...term };
    if (term.semester === 'Spring') {
        lastTerm.semester = 'Fall';
        lastTerm.year -= 1;
    } else if (term.semester.startsWith('Summer')) {
        lastTerm.semester = 'Spring';
    } else if (term.semester === 'Fall') {
        lastTerm.semester = 'Spring';
    }

    // 1. Get academic calendar for last term
    const lastAcademicCalendarResult = await AcademicCalendarDao.getAcademicCalendar(lastTerm);

    // 2. If current date is after last term's advanced_registration_begins, registration is open
    if (lastAcademicCalendarResult.success) {
        const lastDates = lastAcademicCalendarResult.data.calendar;

        // Get current date
        const currentDateResult = await getCurrentDate(null, new TempRes());
        if (!currentDateResult.success) 
            return false;

        return currentDateResult.data >= lastDates.advanced_registration_begins;
    }
    return false; // If no last term academic calendar found, assume registration is not open
}

/**
 * Convert the "days_time" field from the imported class schedule into days, startTime, and endTime.
 * @param {string} daysTime The "days_time" field from the imported class schedule
 * @returns {Object} { days: string, startTime: string, endTime: string }
 */
function parseImportClassDayTime(daysTime) {
    // Example input: "TR 12:30-01:50PM" or "MWF 10:00-10:50AM" or "APPT TBA"

    if (daysTime.includes('TBA')) {
        return {
            days: 'TBA',
            startTime: 'TBA',
            endTime: 'TBA'
        };
    }

    const [daysPart, timePart] = daysTime.split(' ');
    const days = daysPart; // e.g., "TR" or "MWF"
    const [startTime, endTime] = timePart.split('-'); // e.g., ["12:30", "01:50PM"]
    return {
        days,
        startTime,
        endTime
    };
}

/**
 * Convert the "days_time" field from the imported class schedule into days, startTime, and endTime.
 * @param {string} daysTime The "days_time" field from the imported class schedule
 * @returns {Object} { days: string, startTime: string, endTime: string }
 */
function parseImportClassDate(dateStr) {
    // Example input: "25-AUG-2025"
    const [day, monthStr, year] = dateStr.split('-');
    const monthMap = {
        'JAN': 1, 'FEB': 2, 'MAR': 3, 'APR': 4,
        'MAY': 5, 'JUN': 6, 'JUL': 7, 'AUG': 8,
        'SEP': 9, 'OCT': 10, 'NOV': 11, 'DEC': 12
    };
    const month = monthMap[monthStr.toUpperCase()];
    return new Date(year, month - 1, day);
}

class TempRes {
    constructor() {
        this.code = 200;
        this.message = '';
        this.data = null;
    }

    status(code) {
        this.code = code;
        return this;
    }

    json(data) {
        this.data = data;
        return data;
    }
}
