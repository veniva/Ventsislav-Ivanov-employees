import { expect, describe, test } from 'vitest';
import { calcDaysFromMs, createPairPattern, dateFromString, groupByProject, parseCsvData, aggregateWorkInPairsOnProject, calcLongestCommonWorkPair } from './utils';
import { parse } from "fecha";
import type { EmployeesPairRow } from './types';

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

  describe('test groupProjectEmployees', () => {
    test('groups employees correctly', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
      218, 10, 2012-05-16, NULL
      143, 10, 2009-01-01, 2011-04-27`;

      const groupedData = groupByProject(parseCsvData(csvData).projectData);

      expect(Object.keys(groupedData).length).toBe(2);
      expect(groupedData['10']).toBeDefined();
      expect(groupedData['12']).toBeDefined();
      expect(groupedData['10'].length).toBe(2);
      expect(groupedData['12'].length).toBe(1);
      expect(groupedData['12'][0].empId).toBe(143);
      expect(groupedData['10'][0].empId).toBe(218);
      expect(groupedData['10'][1].empId).toBe(143);
    });
  });

  describe('test calcDaysFromMs', () => {
    test('test 0ms', () => {
      const calc = calcDaysFromMs(0);
      expect(calc).toBe(0);
    });

    test('test 1ms', () => {
      const calc = calcDaysFromMs(1);
      expect(calc).toBe(1);
    });

    test('test one day excactly', () => {
      const calc = calcDaysFromMs(86_400_000);
      expect(calc).toBe(1);
    });

    test('test second day started', () => {
      const calc = calcDaysFromMs(86_400_001);
      expect(calc).toBe(2);
    });
  });

  test('test create pair pattern', () => {
    // no matter the order, should return the same pattern for similar pairs of numbers
    expect(createPairPattern(1,2)).toBe('1^2');
    expect(createPairPattern(2,1)).toBe('1^2');
    expect(createPairPattern(5,2)).toBe('2^5');
  });

  describe('test groupByProject', () => {
    
    test('groups correctly and count days', () => {
      const csvData = 
       `143, 12, 2013-11-01, 2014-01-05
        218, 10, 2012-05-16, 2012-05-18
        143, 10, 2012-05-10, 2012-05-30
        220, 12, 2019-01-10, 2019-05-30
        097, 10, 2012-05-10, 2012-05-30
        143, 10, 2012-08-01, 2012-08-09
        097, 10, 2012-08-01, 2012-08-09
        218, 10, 2012-08-02, 2012-08-06`;
      
      const groupedData = groupByProject(parseCsvData(csvData).projectData);
      expect(groupedData['10'].length).toBe(6);
    });

    test('groups correctly and count days', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
       218, 10, 2012-05-16, 2012-05-18
       143, 10, 2012-05-10, 2012-05-18`;

       const groupedData = groupByProject(parseCsvData(csvData).projectData);
       const totalWorkInPairs: Record<string, EmployeesPairRow> = {};
       aggregateWorkInPairsOnProject(groupedData['10'], totalWorkInPairs);

       expect(totalWorkInPairs[createPairPattern(143, 218)]).toEqual({
        id1: 143,
        id2: 218,
        days: 2,
        projects: {10: 2}
       });
    });
  });

  describe('test aggregateWorkInPairsOnProject', () => {
    test('count days in common project for given project', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
       218, 10, 2012-05-16, 2012-05-18
       143, 10, 2012-05-10, 2012-05-16`; // the end is same as start, that counts for 1 day

       const groupedData = groupByProject(parseCsvData(csvData).projectData);
       const totalWorkInPairsOnProject10: Record<string, EmployeesPairRow> = {};
       aggregateWorkInPairsOnProject(groupedData['10'], totalWorkInPairsOnProject10);

       expect(totalWorkInPairsOnProject10[createPairPattern(143, 218)]).toEqual({
        id1: 143,
        id2: 218,
        days: 1,
        projects: {10: 1}
       });

       // no results for project 12
       const aggregated = {};
       aggregateWorkInPairsOnProject(groupedData['12'], aggregated);
       expect(aggregated).toEqual({});
    });

    test('count overlapping dates', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
       218, 10, 2012-05-16, 2012-05-18
       143, 10, 2012-05-10, 2012-05-16`; // the end is same as start, that counts for 1 day

       const groupedData = groupByProject(parseCsvData(csvData).projectData);
       const totalWorkInPairs: Record<string, EmployeesPairRow> = {};
       aggregateWorkInPairsOnProject(groupedData['10'], totalWorkInPairs);

       expect(totalWorkInPairs[createPairPattern(143, 218)]).toEqual({
        id1: 143,
        id2: 218,
        days: 1,
        projects: {10: 1}
       });
    });

    test('aggregates over various rows', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
       218, 10, 2012-05-16, 2012-05-30
       143, 11, 2013-11-01, 2014-01-05
       143, 10, 2013-05-16, 2013-05-20
       143, 10, 2012-05-10, 2012-05-20
       218, 10, 2013-05-10, 2013-05-19`;

       const groupedData = groupByProject(parseCsvData(csvData).projectData);
       const totalWorkInPairs: Record<string, EmployeesPairRow> = {};
       aggregateWorkInPairsOnProject(groupedData['10'], totalWorkInPairs);

       expect(totalWorkInPairs[createPairPattern(143, 218)]).toEqual({
        id1: 143,
        id2: 218,
        days: 7, // 2013 intersects 3 days, 2012 intersects 4 days 
        projects: {10: 7}
       });
    });

    test('aggregates over separate calls', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
       218, 11, 2013-11-16, 2013-11-17
       218, 10, 2012-05-16, 2012-05-30
       143, 11, 2013-11-01, 2014-01-05
       143, 10, 2013-05-16, 2013-05-20
       143, 10, 2012-05-10, 2012-05-20
       218, 10, 2013-05-10, 2013-05-19`;

      const groupedData = groupByProject(parseCsvData(csvData).projectData);
      const totalWorkInPairs: Record<string, EmployeesPairRow> = {};

      aggregateWorkInPairsOnProject(groupedData['10'], totalWorkInPairs);
      aggregateWorkInPairsOnProject(groupedData['10'], totalWorkInPairs); // call it twice
      aggregateWorkInPairsOnProject(groupedData['11'], totalWorkInPairs);

      expect(totalWorkInPairs[createPairPattern(143, 218)]).toEqual({
      id1: 143,
      id2: 218,
      days: 15, // 2013 intersects 3 days, 2012 intersects 4 days  (3+4) * 2 = 14
      projects: {10: 14, 11: 1}
      });
    });
  });

  describe('test calcLongestEmp', () => {
    test('find longest pair', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
       218, 10, 2012-05-16, 2012-05-18
       143, 10, 2012-05-10, 2012-05-30`;

      const pair = calcLongestCommonWorkPair(parseCsvData(csvData).projectData);

      expect(pair).toEqual({
        id1: 143,
        id2: 218,
        days: 2,
        projects: {10: 2}
      });
    });

    test('find longest pair non consecutive data', () => {
      const csvData = 
      `143, 12, 2013-11-01, 2014-01-05
       218, 10, 2012-05-16, 2012-05-18
       143, 10, 2012-05-10, 2012-05-30
       097, 10, 2012-05-10, 2012-05-30
       143, 10, 2012-08-01, 2012-08-09
       097, 10, 2012-08-01, 2012-08-09
       218, 10, 2012-08-02, 2012-08-06`;

      const pair = calcLongestCommonWorkPair(parseCsvData(csvData).projectData);

      expect(pair).toEqual({
        id1: 143,
        id2: 97,
        days: 28,
        projects: {10: 28}
      });
    });
  });
});