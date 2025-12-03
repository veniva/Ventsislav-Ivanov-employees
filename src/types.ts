export type ProjectData = {
  empId: number,
  projectId: number,
  dateFrom: Date,
  dateTo: Date
};

export type ParsedCsvData = {
  projectData: ProjectData[],
  errors: string[]
};

export type Validation = {
  ok: boolean,
  errors: string[]
};

export type ProjectWork = Record<string, number>;

export type EmployeesPairRow = {
  id1: number;
  id2: number;
  days: number;
  projects: ProjectWork;
};