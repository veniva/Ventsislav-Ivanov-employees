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
    expect(dateFromString(dateStr)).toBe(null);
  });
});

describe('test mapCsvData', () => {
  test('parses correctly the sample CSV data', () => {
    const csvData = `143, 12, 2013-11-01, 2014-01-05
    218, 10, 2012-05-16, NULL
    143, 10, 2009-01-01, 2011-04-27`;

    const parsedData = parseCsvData(csvData).projectData;
    
    // first row
    const rowOne = parsedData[0];
    expect(rowOne['empId']).toBe(143);
    expect(rowOne['projectId']).toBe(12);
    expect(rowOne['dateFrom'].toISOString().slice(0, 10)).toBe(parse('2013-11-01', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
    expect(rowOne['dateTo'].toISOString().slice(0, 10)).toBe(parse('2014-01-05', 'YYYY-MM-DD')!.toISOString().slice(0, 10));

    // second row
    const rowTwo = parsedData[1];
    expect(rowTwo['empId']).toBe(218);
    expect(rowTwo['projectId']).toBe(10);
    expect(rowTwo['dateFrom'].toISOString().slice(0, 10)).toBe(parse('2012-05-16', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
    expect(rowTwo['dateTo'].toISOString().slice(0, 10)).toBe(new Date().toISOString().slice(0, 10));

    // third row
    const rowThree = parsedData[2];
    expect(rowThree['empId']).toBe(143);
    expect(rowThree['projectId']).toBe(10);
    expect(rowThree['dateFrom'].toISOString().slice(0, 10)).toBe(parse('2009-01-01', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
    expect(rowThree['dateTo'].toISOString().slice(0, 10)).toBe(parse('2011-04-27', 'YYYY-MM-DD')!.toISOString().slice(0, 10));
  });

  test('DateFrom can be equal to DateTo', () => {
    const csvData = `135, 12, 2013-11-01, 2014-01-05
    218, 10, 2012-05-16, 2012-05-16
    143, 10, 2009-01-01, NULL`;

    const parsedData = parseCsvData(csvData);
    
    expect(parsedData.errors.length).toBe(0);
    expect(parsedData.projectData.length).toBe(3);
    expect(parsedData.projectData[1]['empId']).toBe(218);
  });

  describe('handle errors as expected', () => {
    test('skips row with invalid EmpID', () => {
      const csvData = `some, 12, 2013-11-01, 2014-01-05
      218, 10, 2012-05-16, NULL
      143, 10, 2009-01-01, 2011-04-27`;
  
      const parsedData = parseCsvData(csvData);
      
      expect(parsedData.errors.length).toBe(1);
      expect(parsedData.errors[0]).toMatch(/some/);
      expect(parsedData.projectData.length).toBe(2);
      expect(parsedData.projectData[1]['empId']).toBe(143);
    });

    test('skips row with invalid ProjectID', () => {
      const csvData = `143, 12, 2013-11-01, 2014-01-05
      218, invalid, 2012-05-16, NULL
      143, 10, 2009-01-01, 2011-04-27`;
  
      const parsedData = parseCsvData(csvData);
      
      expect(parsedData.errors.length).toBe(1);
      expect(parsedData.errors[0]).toMatch(/invalid/);
      expect(parsedData.projectData.length).toBe(2);
      expect(parsedData.projectData[1]['empId']).toBe(143);
    });

    test('skips row with invalid DateFrom', () => {
      const csvData = `143, 12, 2013-11-01, 2014-01-05
      218, 10, 2012-05-16, NULL
      143, 10, 2009-01.01, 2011-04-27`;
  
      const parsedData = parseCsvData(csvData);
      
      expect(parsedData.errors.length).toBe(1);
      expect(parsedData.errors[0]).toMatch(/2009-01.01/);
      expect(parsedData.projectData.length).toBe(2);
      expect(parsedData.projectData[1]['empId']).toBe(218);
    });

    test('skips row with invalid DateTo', () => {
      const csvData = `143, 12, 2013-11-01, 2014-01-05
      218, 10, 2012-05-16, NULL
      143, 10, 2009-01-01, NIL`;
  
      const parsedData = parseCsvData(csvData);
      
      expect(parsedData.errors.length).toBe(1);
      expect(parsedData.errors[0]).toMatch(/NIL/);
      expect(parsedData.projectData.length).toBe(2);
      expect(parsedData.projectData[1]['empId']).toBe(218);
    });

    test('skips row if DateFrom > DateTo', () => {
      const csvData = `135, 12, 2013-11-01, 2014-01-05
      218, 10, 2012-05-16, 2012-05-15
      143, 10, 2009-01-01, NULL`;
  
      const parsedData = parseCsvData(csvData);
      
      expect(parsedData.errors.length).toBe(1);
      expect(parsedData.errors[0]).toMatch(/2012-05-16/);
      expect(parsedData.errors[0]).toMatch(/2012-05-15/);
      expect(parsedData.projectData.length).toBe(2);
      expect(parsedData.projectData[1]['empId']).toBe(143);
    });
  });

});