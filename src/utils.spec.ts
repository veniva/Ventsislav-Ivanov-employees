import { expect, describe, test } from 'vitest';
import { dateFromString, parseCsvData } from './utils';
import { parse } from "fecha";

describe('test dateFromString', () => {
  test('Parses YYYY-MM-DD date correctly.', () => {
    const dateStr = '2025-12-03';
    const date =  dateFromString(dateStr);
    expect(date).toBeInstanceOf(Date);
  });

  test('Parses MM/DD/YYYY date correctly.', () => {
    const dateStr = '12/03/2025';
    const date =  dateFromString(dateStr);
    expect(date).toBeInstanceOf(Date);
  });

  test('Parses DD.MM.YYYY date correctly.', () => {
    const dateStr = '12.03.2025';
    const date =  dateFromString(dateStr);
    expect(date).toBeInstanceOf(Date);
  });

  test('Throws if invalid format is passed.', () => {
    const dateStr = '12-31-2025';
    expect(() => dateFromString(dateStr)).toThrowError();
  });
});

describe('test mapCsvData', () => {
  test('parses correctly the sample CSV data', () => {
    const csvData = `143, 12, 2013-11-01, 2014-01-05
    218, 10, 2012-05-16, NULL
    143, 10, 2009-01-01, 2011-04-27`;

    const parsedData = parseCsvData(csvData);
    
    // first row
    const rowOneIdx = 0;
    expect(parsedData[rowOneIdx]['empId']).toBe(143);
    expect(parsedData[rowOneIdx]['projectId']).toBe(12);
    expect(parsedData[rowOneIdx]['dateFrom'].toISOString().slice(0, 10)).toBe(parse('2013-11-01', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
    expect(parsedData[rowOneIdx]['dateTo'].toISOString().slice(0, 10)).toBe(parse('2014-01-05', 'YYYY-MM-DD')!.toISOString().slice(0, 10));

    // second row
    const rowTwoIdx = 1;
    expect(parsedData[rowTwoIdx]['empId']).toBe(218);
    expect(parsedData[rowTwoIdx]['projectId']).toBe(10);
    expect(parsedData[rowTwoIdx]['dateFrom'].toISOString().slice(0, 10)).toBe(parse('2012-05-16', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
    expect(parsedData[rowTwoIdx]['dateTo'].toISOString().slice(0, 10)).toBe(new Date().toISOString().slice(0, 10));

    // third row
    const rowThreeIdx = 2;
    expect(parsedData[rowThreeIdx]['empId']).toBe(143);
    expect(parsedData[rowThreeIdx]['projectId']).toBe(10);
    expect(parsedData[rowThreeIdx]['dateFrom'].toISOString().slice(0, 10)).toBe(parse('2009-01-01', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
    expect(parsedData[rowThreeIdx]['dateTo'].toISOString().slice(0, 10)).toBe(parse('2011-04-27', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
  });

});