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
    const csvRow = csvRowStr.split(',').map(i => i.trim());
    let projectDataRow = {
      empId: parseInt(csvRow[EmpID]),
      projectId: parseInt(csvRow[ProjectID]),
      dateFrom: dateFromString(csvRow[DateFrom]),
      dateTo: csvRow[DateTo] !== 'NULL' ? dateFromString(csvRow[DateTo]) : new Date()
    };

    // validate
    const validation = validateData(projectDataRow, csvRow);
    if (!validation.ok) {
      errors.push(`There were one or more errors on line ${i+1}: ${validation.errors.join(', ')}`);
      continue;
    }

    projectData.push(projectDataRow as ProjectData);
  }

  return {
    projectData,
    errors
  };
};

export const calcLongestEmp = () => {

};
