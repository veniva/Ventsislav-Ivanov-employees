import { DateFormats, DateFrom, DateTo, EmpID, ProjectID } from "./config";
import type { EmployeesPairRow, ParsedCsvData, ProjectData, Validation } from "./types";
import { parse } from "fecha";

/**
 * Converts the date string into Date object.
 * Compatible with various date formats.
 * 
 * @param dateStr 
 */
export const dateFromString = (dateStr: string): Date|null => {
  for (const format of DateFormats) {
    const date = parse(dateStr, format);
    if (date instanceof Date) {
      return date;
    }
  }

  return null;
};

/**
 * Make sure that parsed data is valid and ready for using it.
 * 
 * @param projectDataRow An object representing CSV data parsed row
 * @returns {Validation} If errors are found, `errors` will contain it and `ok` will be `false`
 */
export const validateData = (projectDataRow: any, csvRow: string[]): Validation => {
  const errors = [];
  let datesAreValid = true;

  if (isNaN(projectDataRow.empId)) {
    errors.push(`"EmpID" must be number. Provided value: '${csvRow[EmpID]}'`);
  }

  if (isNaN(projectDataRow.projectId)) {
    errors.push(`"ProjectID" must be number. Provided value: '${csvRow[ProjectID]}'`);
  }

  if (!(projectDataRow.dateFrom instanceof Date)) {
    datesAreValid = false;
    errors.push(`"DateFrom" must be in valid date format. Provided value: '${csvRow[DateFrom]}'`);
  }

  if (!(projectDataRow.dateTo instanceof Date)) {
    datesAreValid = false;
    errors.push(`"DateTo" must be in valid date format. Provided value: '${csvRow[DateTo]}'`);
  }

  // also check if `DateTo` is not greater than `DateFrom`
  if (datesAreValid && projectDataRow.dateFrom.getTime() > projectDataRow.dateTo.getTime()) {
    errors.push(`"DateFrom" must be before "DateTo": DateFrom='${csvRow[DateFrom]}', DateTo='${csvRow[DateTo]}'`);
  }

  return {
    ok: errors.length === 0,
    errors
  };
};

/**
 * Parses CSV data into array of objects. Rows containing invalid data will be skipped, with the rest of the rows processed.
 * 
 * @param csvData 
 * @returns {ParsedCsvData} If sucessfully parsed populates the `projectData` with `array` of objects or `empty array`. 
 * If there are errors, `errors` array will contain them.
 * 
 * @throws {Error} If it was not possible to parse the date.
 */
export const parseCsvData = (rawData: string): ParsedCsvData => {
  const csvRowData = rawData.split(/\r\n|\n/);
  const projectData: ProjectData[] = [];
  const errors = [];

  for(let i = 0; i < csvRowData.length; i++) {
    const csvRowStr = csvRowData[i];
    if(!csvRowStr.length) continue; // skip any empty rows
    
    const csvRow = csvRowStr.split(',').map(i => i.trim());
    const projectDataRow = {
      empId: parseInt(csvRow[EmpID]),
      projectId: parseInt(csvRow[ProjectID]),
      dateFrom: dateFromString(csvRow[DateFrom]),
      dateTo: csvRow[DateTo] !== 'NULL' ? dateFromString(csvRow[DateTo]) : new Date()
    };

    // validate
    const validation = validateData(projectDataRow, csvRow);
    if (!validation.ok) {
      errors.push(`There were one or more errors on line ${i+1}: ${validation.errors.join(', ')}`);
      continue; // skip this invalid row
    }

    projectData.push(projectDataRow as ProjectData);
  }

  return {
    projectData,
    errors
  };
};

export const groupByProject = (projectData: ProjectData[]): Record<string, ProjectData[]> => {
  const groupedByProject: Record<string, ProjectData[]> = {};
  for (const row of projectData) {
    if (!groupedByProject[row.projectId]) {
      groupedByProject[row.projectId] = [];
    }
    groupedByProject[row.projectId].push(row);
  }

  return groupedByProject;
};

/**
 * Converts ms into days rounding up (if day is started is counted as 1 day)
 * 
 * @param ms 
 * @returns 
 */
export const calcDaysFromMs = (ms: number): number => {
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
};

/**
 * Create unique id to accumulate all the days worked togather on any project for all the valid pairs of employees.
 * For any given numbers will create the same pattern nomatter the order.
 * 
 * @returns the unique pattern
 */
export const createPairPattern = (id1: number, id2: number) => {
  return id1 < id2 ? `${id1}^${id2}` : `${id2}^${id1}`;
};

/**
 * Calculates the total days worked by pair of employees on a project. Overlapping start and end dates count as 1 day.
 * Algorithm cost is `O(n^2)` because of the nested loop. That's why we only walk one project at a time, making the overall work more efficient.
 */
export const aggregateWorkInPairsOnProject = (commonProject: ProjectData[], aggregatedWork: Record<string, EmployeesPairRow>): void => {

  for (let i = 0; i < commonProject.length; i++) {
    for (let j = i+1; j < commonProject.length; j++) {
      // don't compare if this is the same employee
      if (commonProject[i].empId === commonProject[j].empId) continue;


      // take the greater start date
      const start = commonProject[i].dateFrom.getTime() > commonProject[j].dateFrom.getTime() ? commonProject[i].dateFrom : commonProject[j].dateFrom;
      // take the smaller end date
      const end = commonProject[i].dateTo.getTime() < commonProject[j].dateTo.getTime() ? commonProject[i].dateTo : commonProject[j].dateTo;

      // calculate the diff
      const workedTogatherMs = end.getTime() - start.getTime();
      if (workedTogatherMs >= 0) { // has intersection (worked togather)
        // sort the ids so that same pair result in same token despite the order
        const [id1, id2] = [commonProject[i].empId, commonProject[j].empId].sort();

        const uniquePattern = createPairPattern(id1, id2);

        const days = calcDaysFromMs(workedTogatherMs);
        const daysAdjusted = days === 0 ? 1 : days; // let any overlapping dates count for 1 day
        const pairWork = aggregatedWork[uniquePattern];
        const projectId = commonProject[i].projectId;

        // update in place
        aggregatedWork[uniquePattern] = {
          id1,
          id2,
          days: (pairWork?.days || 0) + daysAdjusted,
          projects: {...pairWork?.projects, [projectId]: (pairWork?.projects[projectId] || 0) + daysAdjusted}
        }
      }
    }
  }
};

/**
 * Calculates the longest working coleagues on common projects.
 * Calls all the other helper functions involved in the calculation.
 * 
 * @param {ProjectData[]} projectData Data compiled from the CSV into JS.
 * @returns {EmployeesPairRow|null} The row containing the longes working coleagues and their projects, or `null` if no such pair exists (no rows or only invalid rows)
 */
export const calcLongestCommonWorkPair = (projectData: ProjectData[]): EmployeesPairRow|null => {
  let longestPair: EmployeesPairRow|null = null;
  let longestDays = 0;
  const aggregatedWork: Record<string, EmployeesPairRow> = {};

  const groupedByProject: Record<string, ProjectData[]> = groupByProject(projectData);
  for (const projectId of Object.keys(groupedByProject)) {
    const groupedProjectData = groupedByProject[projectId];
    aggregateWorkInPairsOnProject(groupedProjectData, aggregatedWork);
  }

  for (const pairToken of Object.keys(aggregatedWork)) {
    const row = aggregatedWork[pairToken];
    if (row.days > longestDays) {
      longestPair = row;
      longestDays = row.days;
    }
  }

  return longestPair;
};