#!/usr/bin/env node
import {
  getCourseByCode,
  getCoursesByCourseType,
  getCoursesByPrefix,
  searchCourses,
} from "./index.js";

const args = process.argv.slice(2);

if (args.length === 0) {
  printUsage();
  process.exit(1);
}

const mode = args[0];
const query = args[1];
const flags = parseFlags(args.slice(2));

try {
  switch (mode) {
    case "prefix": {
      if (!query) {
        throw new Error("Please provide a course prefix (e.g., CSE).");
      }
      await runAndPrint(() => getCoursesByPrefix(query, flags));
      break;
    }
    case "type": {
      if (!query) {
        throw new Error("Please provide a course type identifier.");
      }
      await runAndPrint(() =>
        getCoursesByCourseType(query, { ...flags, courseType: query })
      );
      break;
    }
    case "code": {
      if (!query || !args[2]) {
        throw new Error("Please provide both prefix and course number (e.g., code CSE 214).");
      }
      const courseNumber = args[2];
      const codeFlags = parseFlags(args.slice(3));
      await runAndPrint(() => getCourseByCode(query, courseNumber, codeFlags));
      break;
    }
    case "search": {
      if (!query) {
        throw new Error("Please provide a keyword to search for.");
      }
      await runAndPrint(() => searchCourses(query, flags));
      break;
    }
    default:
      printUsage();
      process.exit(1);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

function parseFlags(argumentList) {
  const options = {
    expandDetails: false,
  };

  for (let index = 0; index < argumentList.length; index += 1) {
    const token = argumentList[index];
    if (!token.startsWith("--")) {
      continue;
    }

    const flag = token.slice(2);
    switch (flag) {
      case "page":
        options.page = parseInt(argumentList[index + 1], 10);
        index += 1;
        break;
      case "limit":
        options.limit = parseInt(argumentList[index + 1], 10);
        index += 1;
        break;
      case "details":
        options.expandDetails = true;
        break;
      case "prefix":
        options.prefix = argumentList[index + 1];
        index += 1;
        break;
      case "type":
        options.courseType = argumentList[index + 1];
        index += 1;
        break;
      default:
        break;
    }
  }

  return options;
}

async function runAndPrint(fn) {
  const result = await fn();
  console.log(JSON.stringify(result, null, 2));
}

function printUsage() {
  console.log(`
Usage:
  node src/cli.js prefix <PREFIX> [--page N] [--limit N] [--details]
  node src/cli.js type <TYPE_ID> [--page N] [--limit N] [--details]
  node src/cli.js code <PREFIX> <NUMBER>
  node src/cli.js search <KEYWORD> [--page N] [--limit N] [--details]

Flags:
  --page N        Pagination index (default: 1)
  --limit N       Maximum number of results to return from the page
  --details       Fetch full course details for each result
  --type VALUE    Override type filter (useful with search mode)
  --prefix VALUE  Combine prefix filter with search or type modes
`);
}

