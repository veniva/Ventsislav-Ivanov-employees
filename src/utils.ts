import { DateFrom, DateTo, EmpID, ProjectID } from "./config";
import type { ProjectData } from "./types";
import { parse } from "fecha";

/**
 * Converts the date string into Date object.
 * Compatible with various date formats.
 * 
 * @throws {Error} If it was not possible to parse the date.
 * 
 * @param dateStr 
 */
export const dateFromString = (dateStr: string): Date => {
  // We can add more date formats to be tried.
  // Order matters - formats will be tried in order.
  const dateFormats = ["YYYY-MM-DD", "MM/DD/YYYY", "DD.MM.YYYY"];

  for (const format of dateFormats) {
    const date = parse(dateStr, format);
    if (date instanceof Date) {
      return date;
    }
  }

  throw new Error(`Incompatible date provided in CSV data: ${dateStr}`);
};

/**
 * Parses CSV data into array of objects.
 * 
 * @param csvData 
 * @returns If sucessfully parsed returns `array` of objects or `empty array`. If error occurred returns `null`.
 * 
 * @throws
 */
export const parseCsvData = (rawData: string): ProjectData[] => {
  const csvRowData = rawData.split(/\r\n|\n/);
  const projectData: ProjectData[] = [];

  for(const csvRowStr of csvRowData) {
    const csvRow = csvRowStr.split(',').map(i => i.trim());
    let projectDataRow: ProjectData|null = null;

    projectDataRow = {
      empId: parseInt(csvRow[EmpID]),
      projectId: parseInt(csvRow[ProjectID]),
      dateFrom: dateFromString(csvRow[DateFrom]),
      dateTo: csvRow[DateTo] !== 'NULL' ? dateFromString(csvRow[DateTo]) : new Date()
    };

    // validate
    

    projectData.push(projectDataRow);
  }

  return projectData;
};

export const calcLongestEmp = () => {

};
