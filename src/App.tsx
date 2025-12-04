import './App.css';
import { App as AntdApp, Button, Input, Space, Table } from 'antd';
import { useRef, useState } from 'react';
import { calcLongestCommonWorkPair, parseCsvData } from './utils';

function App() {
  const { notification } = AntdApp.useApp();
  const [fileName, setFileName] = useState('');
  const [dataSource, setDataSource] = useState<any[]>([]);
  const [total, setTotal] = useState<any>('');
  const fileRef = useRef<HTMLInputElement>(null);

  const onClick = () => {
    fileRef.current?.click();
  };

  const setEmpty = () => {
    setDataSource([]);
    setTotal('');
  };

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const csvText = await file.text();
    formatAsTableData(csvText);
  };

  const formatAsTableData = (csvText: string) => {
    setEmpty(); // remove previous data
    const parsedData = parseCsvData(csvText);
    const calculation = calcLongestCommonWorkPair(parsedData.projectData);
    if (calculation) {
      const dataSource = Object.keys(calculation.projects).map((projectId: string, index: number) => {
        return {
          key: index,
          empl1: calculation.id1,
          empl2: calculation.id2,
          projectId: projectId,
          daysWorked: calculation.projects[projectId],
        };
      });
      setDataSource(dataSource);
      setTotal(calculation.days);
    } else {
      notification.info({title: 'No useful data was extracted from CSV file.'});
    }

    // each invalid row provided in the CSV dataset will result in 1 error
    parsedData.errors?.forEach(error => {
      notification.error({title: error, duration: 10 });
    });
  };

  return (
    <>
      <div>
        <h1>Test Task</h1>
      </div>
      <div>
        <h2>Pair of employees who have worked together</h2>
      </div>
      <div className="card">
        <Space>
          <Input
            value={fileName}
            placeholder="No file selected"
            readOnly
            style={{ width: 250 }}
          />
          <Button type="primary" onClick={onClick}>
            Load CSV
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            onChange={onChange}
            style={{ display: 'none' }}
          />
        </Space>
      </div>
      <Table dataSource={dataSource} columns={columns} 
      summary={() => {
        return (
          <Table.Summary.Row>
            <Table.Summary.Cell index={2} colSpan={3}>Total:</Table.Summary.Cell>
            <Table.Summary.Cell index={3}>
              <strong>{total}</strong>
            </Table.Summary.Cell>
          </Table.Summary.Row>
        );
      }}/>
    </>
  )
}

export default App;

const columns = [
  {
    title: 'Employee ID #1',
    dataIndex: 'empl1',
    key: 'empl1',
  },
  {
    title: 'Employee ID #2',
    dataIndex: 'empl2',
    key: 'empl2',
  },
  {
    title: 'Project ID',
    dataIndex: 'projectId',
    key: 'projectId',
  },
  {
    title: 'Days worked',
    dataIndex: 'daysWorked',
    key: 'daysWorked',
  },
];