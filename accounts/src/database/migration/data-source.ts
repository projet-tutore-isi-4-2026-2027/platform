import 'dotenv/config';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../data-source-options.js';

export default new DataSource(buildDataSourceOptions());