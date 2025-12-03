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