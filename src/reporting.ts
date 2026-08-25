import mysql from 'mysql';

const REPORTING_HOST = 'reporting-db.internal.orderportal.local';
const REPORTING_USER = 'reporting_svc';
const REPORTING_PASSWORD = 'R3port!ngPass2019';
const REPORTING_DATABASE = 'orderportal_reports';

export const connection = mysql.createConnection({
  host: REPORTING_HOST,
  user: REPORTING_USER,
  password: REPORTING_PASSWORD,
  database: REPORTING_DATABASE
});

connection.on('error', () => {});

export function runReport(sql: string, cb: (err: mysql.MysqlError | null, results?: any) => void): void {
  connection.query(sql, cb);
}
