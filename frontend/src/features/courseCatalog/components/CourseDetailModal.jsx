import { useEffect } from 'react';

const CREDIT_TEXT = 'credit';
const CREDITS_TEXT = 'credits';

export default function CourseDetailModal({ course, onClose }) {
    // Close modal on Escape key
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [onClose]);

    if (!course) return null;

    // Format credits display
    const formatCredits = (credits) => {
        if (!credits || credits.length === 0) return 'N/A';
        if (credits.length === 1) {
            return `${credits[0]} ${credits[0] === 1 ? CREDIT_TEXT : CREDITS_TEXT}`;
        }
        return `${Math.min(...credits)}-${Math.max(...credits)} ${CREDITS_TEXT}`;
    };

    // Format course requirements
    const formatCourseRequirement = (req) => {
        let courseStr = `${req.subject} ${req.courseNum}`;
        if (req.minGrade && req.minGrade !== 'C') {
            courseStr += ` (Min grade: ${req.minGrade})`;
        }
        if (req.higher) {
            courseStr += ' or higher';
        }
        return courseStr;
    };

    // Format prerequisite courses
    const formatPrerequisites = (prereqs) => {
        if (!prereqs || prereqs.length === 0) return 'None';
        
        return prereqs.map((andGroup, index) => {
            const orCourses = andGroup.map(formatCourseRequirement).join(' OR ');
            return (
                <span key={index}>
                    {index > 0 && ' AND '}
                    {andGroup.length > 1 ? `(${orCourses})` : orCourses}
                </span>
            );
        });
    };

    // Format SBCs
    const formatSBCs = (sbcs) => {
        if (!sbcs || sbcs.length === 0) return 'None';
        return sbcs.map(sbc => sbc.sbc).join(', ');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4" onClick={onClose}>
            <div 
                className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="sticky top-0 z-10 bg-[#6B000d] px-6 py-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <h2 className="text-2xl font-bold text-white">
                                {course.subject} {course.courseNum}
                            </h2>
                            <p className="mt-1 text-lg text-white">{course.title}</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="ml-4 rounded-full p-2 text-white transition-colors hover:bg-white hover:bg-opacity-20"
                            aria-label="Close modal"
                        >
                            <svg
                                className="h-6 w-6"
                                fill="none"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    {/* Description */}
                    <div className="mb-6">
                        <h3 className="mb-2 text-lg font-semibold text-gray-800">Description</h3>
                        <p className="leading-relaxed text-gray-700">{course.description}</p>
                    </div>

                    {/* Credits */}
                    <div className="mb-6">
                        <h3 className="mb-2 text-lg font-semibold text-gray-800">Credits</h3>
                        <p className="text-gray-700">{formatCredits(course.credits)}</p>
                    </div>

                    {/* SBCs Satisfied */}
                    {course.sbcsSatisfied && course.sbcsSatisfied.length > 0 && (
                        <div className="mb-6">
                            <h3 className="mb-2 text-lg font-semibold text-gray-800">
                                SBC Requirements Satisfied
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {course.sbcsSatisfied.map((sbc, index) => (
                                    <span
                                        key={index}
                                        className="rounded-full bg-[#6B000d] px-3 py-1 text-sm font-medium text-white"
                                    >
                                        {sbc.sbc}
                                        {sbc.partialFulfillment && ' (Partial)'}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Prerequisites */}
                    {course.prerequisiteCourses && course.prerequisiteCourses.length > 0 && (
                        <div className="mb-6">
                            <h3 className="mb-2 text-lg font-semibold text-gray-800">Prerequisites</h3>
                            <p className="text-gray-700">
                                {formatPrerequisites(course.prerequisiteCourses)}
                            </p>
                        </div>
                    )}

                    {/* Corequisites */}
                    {course.corequisiteCourses && course.corequisiteCourses.length > 0 && (
                        <div className="mb-6">
                            <h3 className="mb-2 text-lg font-semibold text-gray-800">Corequisites</h3>
                            <p className="text-gray-700">
                                {formatPrerequisites(course.corequisiteCourses)}
                            </p>
                        </div>
                    )}

                    {/* Antirequisites */}
                    {course.antirequisiteCourses && course.antirequisiteCourses.length > 0 && (
                        <div className="mb-6">
                            <h3 className="mb-2 text-lg font-semibold text-gray-800">
                                May Not Be Taken For Credit With
                            </h3>
                            <p className="text-gray-700">
                                {course.antirequisiteCourses.map(formatCourseRequirement).join(', ')}
                            </p>
                        </div>
                    )}

                    {/* Advisory Prerequisites */}
                    {course.advisoryPrerequisites && (
                        <div className="mb-6">
                            <h3 className="mb-2 text-lg font-semibold text-gray-800">
                                Advisory Prerequisites
                            </h3>
                            <p className="text-gray-700">{course.advisoryPrerequisites}</p>
                        </div>
                    )}

                    {/* Class Standing Requirements */}
                    {course.prerequisiteClassStandings && course.prerequisiteClassStandings.length > 0 && (
                        <div className="mb-6">
                            <h3 className="mb-2 text-lg font-semibold text-gray-800">
                                Class Standing Required
                            </h3>
                            <p className="text-gray-700">
                                {course.prerequisiteClassStandings.join(', ')}
                            </p>
                        </div>
                    )}

                    {/* Department Permission */}
                    {course.departmentPermissionRequired && (
                        <div className="mb-6">
                            <div className="rounded-lg bg-yellow-50 p-4">
                                <p className="font-medium text-yellow-800">
                                    ⚠️ Department permission required
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Classie Link */}
                    <a
                        className="font-bold text-red-900 underline mb-6"
                        href={`https://classie-evals.stonybrook.edu/?SearchKeyword=${course.subject}+${course.courseNum}&SearchTerm=ALL`}
                        target="_blank"
                    >
                        Classie Evals
                    </a>

                    {/* Version Info */}
                    {course.version && (
                        <div className="mt-8 border-t pt-4">
                            <p className="text-sm text-gray-500">
                                Catalog Version: {course.version.semester} {course.version.year}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="sticky bottom-0 bg-gray-50 px-6 py-4">
                    <button
                        onClick={onClose}
                        className="w-full rounded bg-[#6B000d] px-6 py-2 font-medium text-white transition-all hover:shadow-lg"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

