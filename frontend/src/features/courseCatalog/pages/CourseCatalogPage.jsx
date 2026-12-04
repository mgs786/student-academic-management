import { useState, useEffect } from 'react';
import { courseService } from '../../../services/courseService';
import CourseDetailModal from '../components/CourseDetailModal';

export default function CourseCatalogPage() {
    const [prefix, setPrefix] = useState('');
    const [codeNumber, setCodeNumber] = useState('');
    const [type, setType] = useState('');
    const [combinedFilter, setCombinedFilter] = useState('');
    const [keyword, setKeyword] = useState('');
    const [wholeWord, setWholeWord] = useState(true);

    // State for dropdown options
    const [prefixOptions, setPrefixOptions] = useState([]);

    // State for results
    const [courses, setCourses] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // State for course detail modal
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [loadingCourse, setLoadingCourse] = useState(false);

    // Fetch prefixes and types on component mount
    useEffect(() => {
        fetchPrefixes();
    }, []);

    useEffect(() => {
        if (prefix) {
            setCombinedFilter(prefix);
        } else if (type) {
            setCombinedFilter(type);
        } else {
            setCombinedFilter('');
        }
    }, [prefix, type]);

    const fetchPrefixes = async () => {
        try {
            const data = await courseService.getPrefixes();
            setPrefixOptions(data);
        } catch (err) {
            console.error('Error loading prefixes:', err);
        }
    };

    const fetchCourses = async (page = 1) => {
        setLoading(true);
        setError(null);

        try {
            const filters = {
                prefix,
                code: codeNumber,
                type,
                keyword,
                wholeWord,
            };

            const { courses: fetchedCourses, pagination: paginationData } =
                await courseService.getCourses(filters, page, 100);

            setCourses(fetchedCourses);
            setPagination(paginationData);
            setCurrentPage(page);
        } catch (err) {
            setError('Failed to fetch courses. Please try again.');
            console.error('Error fetching courses:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFilter = () => {
        setCurrentPage(1);
        fetchCourses(1);
    };

    const handlePageChange = (newPage) => {
        fetchCourses(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCourseClick = async (courseId) => {
        setLoadingCourse(true);
        try {
            const courseDetails = await courseService.getCourseById(courseId);
            setSelectedCourse(courseDetails);
        } catch (err) {
            console.error('Error fetching course details:', err);
            setError('Failed to load course details. Please try again.');
        } finally {
            setLoadingCourse(false);
        }
    };

    const handleCloseModal = () => {
        setSelectedCourse(null);
    };

    const combinedFilterOptions = prefixOptions.map(({ code, name }) => ({
        label: name ? `${code} - ${name}` : code,
        value: code,
    }));

    const handleCombinedFilterChange = (value) => {
        setCombinedFilter(value);

        if (!value) {
            setPrefix('');
            setType('');
            return;
        }

        setPrefix(value);
        setType(value);
    };

    const selectedPrefixOption = prefixOptions.find((option) => option.code === (prefix || type));
    const filterHeading = (() => {
        if (prefix || type) {
            const code = selectedPrefixOption?.code || prefix || type;
            const name = selectedPrefixOption?.name;
            return `${code}${name ? ` - ${name}` : ''} Courses`;
        }
        return 'All Courses';
    })();

    return (
        <div className="mx-auto min-h-screen bg-white p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between">
                    <h1 className="text-5xl font-bold">Course Descriptions</h1>
                </div>
                <hr className="mt-4 border-t-2 border-gray-300" />
            </div>

            {/* Description */}
            <div className="mb-6">
                <p className="mb-4 text-sm leading-relaxed">
                    The following is a list of all undergraduate courses currently offered by Stony Brook
                    University. Users can search by course prefix, number and/or keyword.
                </p>
                <p className="text-sm">
                    <strong>Note:</strong> Users that would like to view comprehensive course information
                    (description, credits, SBC, prerequisites etc) for all courses within a specific subject
                    can use the following steps:
                </p>
                <ul className="ml-6 mt-2 list-disc text-sm">
                    <li className="mb-1">
                        Select your prefix (ex. PHY) and/or keyword (ex. QPS) and filter. If this option is not
                        selected, all courses will be available, with 100 listed per page.
                    </li>
                    <li className="mb-1">
                        Click the printer icon on the top right. This will open a new window.
                    </li>
                    <li className="mb-1">
                        Click &quot;Expand All Courses.&quot; All course information will now appear.
                    </li>
                </ul>
            </div>

            {/* Course Filter Section */}
            <div className="mb-6">
                <div className="bg-[#6B000d] px-4 py-2">
                    <h2 className="text-lg font-bold text-white">Course Filter</h2>
                </div>
                <div className="border border-gray-300 bg-white p-4">
                    <p className="mb-4 text-sm">
                        Filter this list of courses using course prefix, course code, keywords or any
                        combination.
                    </p>

                    {/* Filter Form */}
                    <div className="mb-4">
                        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                            {/* Prefix / Type */}
                            <div>
                                <label className="mb-1 block text-sm font-medium">Prefix / Type:</label>
                                <select
                                    value={combinedFilter}
                                    onChange={(e) => handleCombinedFilterChange(e.target.value)}
                                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-[#6B000d] focus:outline-none focus:ring-1 focus:ring-[#6B000d]"
                                >
                                    <option value="">All Prefixes &amp; Types</option>
                                    {combinedFilterOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Code or Number */}
                            <div>
                                <label className="mb-1 block text-sm font-medium">Code or Number:</label>
                                <input
                                    type="text"
                                    value={codeNumber}
                                    onChange={(e) => setCodeNumber(e.target.value)}
                                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-[#6B000d] focus:outline-none focus:ring-1 focus:ring-[#6B000d]"
                                />
                            </div>

                            {/* Keyword or Phrase */}
                            <div>
                                <label className="mb-1 block text-sm font-medium">Keyword or Phrase:</label>
                                <input
                                    type="text"
                                    value={keyword}
                                    onChange={(e) => setKeyword(e.target.value)}
                                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-[#6B000d] focus:outline-none focus:ring-1 focus:ring-[#6B000d]"
                                />
                            </div>
                        </div>

                        {/* Checkbox and Filter Button */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    id="wholeWord"
                                    checked={wholeWord}
                                    onChange={(e) => setWholeWord(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-[#6B000d] focus:ring-[#6B000d]"
                                />
                                <label htmlFor="wholeWord" className="ml-2 text-sm">
                                    Find whole word or phrase only.
                                </label>
                            </div>

                            <button
                                onClick={handleFilter}
                                className="rounded bg-[#6B000d] px-6 py-2 text-sm font-medium text-white transition-all hover:shadow-lg"
                            >
                                Filter
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Results Section */}
            {loading && (
                    <div className="mt-8 text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[#6B000d] border-r-transparent"></div>
                    <p className="mt-2 text-gray-600">Loading courses...</p>
                </div>
            )}

            {error && (
                <div className="mt-8 rounded border border-red-300 bg-red-50 p-4 text-red-700">
                    {error}
                </div>
            )}

            {!loading && !error && courses.length > 0 && (
                <div className="mt-8">
                    {/* Results Header */}
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-2xl font-bold">{filterHeading}</h2>
                        {pagination && (
                            <p className="text-sm text-gray-600">
                                Showing {courses.length} of {pagination.totalCourses} courses (Page{' '}
                                {pagination.currentPage} of {pagination.totalPages})
                            </p>
                        )}
                    </div>

                    {/* Course List */}
                    <ul className="space-y-2">
                        {courses.map((course) => (
                            <li key={course.id}>
                                <button
                                    onClick={() => handleCourseClick(course.id)}
                                    className="text-left text-blue-600 transition-colors hover:text-blue-800 hover:underline"
                                    disabled={loadingCourse}
                                >
                                    {course.fullTitle}
                                </button>
                            </li>
                        ))}
                    </ul>

                    {/* Pagination */}
                    {pagination && pagination.totalPages > 1 && (
                        <div className="mt-6 flex items-center justify-center gap-2">
                            <button
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={!pagination.hasPrevPage}
                                className="rounded bg-[#6B000d] px-4 py-2 text-sm font-medium text-white transition-all hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Previous
                            </button>

                            <div className="flex gap-1">
                                {[...Array(pagination.totalPages)].map((_, index) => {
                                    const pageNum = index + 1;
                                    // Show first 3, last 3, and current +/- 1 pages
                                    if (
                                        pageNum <= 3 ||
                                        pageNum > pagination.totalPages - 3 ||
                                        (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                                    ) {
                                        return (
                                            <button
                                                key={pageNum}
                                                onClick={() => handlePageChange(pageNum)}
                                                className={`rounded px-3 py-2 text-sm font-medium transition-all ${currentPage === pageNum
                                                        ? 'bg-[#6B000d] text-white'
                                                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                                    }`}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    } else if (
                                        pageNum === 4 && currentPage > 5 ||
                                        pageNum === pagination.totalPages - 3 && currentPage < pagination.totalPages - 4
                                    ) {
                                        return (
                                            <span key={pageNum} className="px-2 py-2 text-gray-500">
                                                ...
                                            </span>
                                        );
                                    }
                                    return null;
                                })}
                            </div>

                            <button
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={!pagination.hasNextPage}
                                className="rounded bg-[#6B000d] px-4 py-2 text-sm font-medium text-white transition-all hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}

            {!loading && !error && courses.length === 0 && pagination && (
                <div className="mt-8 rounded border border-gray-300 bg-gray-50 p-8 text-center">
                    <p className="text-gray-600">
                        No courses found matching your criteria. Try adjusting your filters.
                    </p>
                </div>
            )}

            {/* Course Detail Modal */}
            {selectedCourse && (
                <CourseDetailModal
                    course={selectedCourse}
                    onClose={handleCloseModal}
                />
            )}

            {/* Loading Overlay for Course Details */}
            {loadingCourse && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
                    <div className="rounded-lg bg-white p-6 shadow-xl">
                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[#6B000d] border-r-transparent"></div>
                        <p className="mt-2 text-gray-600">Loading course details...</p>
                    </div>
                </div>
            )}
        </div>
    );
}
