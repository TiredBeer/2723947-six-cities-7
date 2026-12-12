#!/usr/bin/env node
import 'reflect-metadata';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import chalk from 'chalk';
import {config as loadEnv} from 'dotenv';
import {ImportOffers} from './import-offers.js';
import {Component} from './shared/di/component.js';
import {container} from './shared/di/container.js';
import {generateOffers} from './offer-generator.js';

const PACKAGE_PATH = resolve(dirname(fileURLToPath(import.meta.url)), '../package.json');

function printHelp(): void {
  console.log(chalk.cyan('Программа для подготовки данных для REST API сервера.'));
  console.log(chalk.dim('Использование: npm run cli -- --<command> [аргументы]'));
  console.log(`${chalk.green('--help')}                         показать справку`);
  console.log(`${chalk.green('--version')}                      показать версию из package.json`);
  console.log(`${chalk.green('--import <path> [mongodb-uri]')}  сохранить предложения из TSV в MongoDB`);
  console.log(`${chalk.green('--generate <n> <path> <url>')}     сгенерировать TSV из данных JSON-сервера`);
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case undefined:
    case '--help':
      printHelp();
      return;
    case '--version': {
      const {version} = JSON.parse(readFileSync(PACKAGE_PATH, 'utf8')) as {version: string};
      console.log(chalk.green(version));
      return;
    }
    case '--import': {
      const [path, uriArgument] = args;
      if (!path || args.length > 2) {
        throw new Error('Укажите путь: --import <path> [mongodb-uri]');
      }
      loadEnv();
      const uri = uriArgument ?? process.env.MONGODB_URI;
      if (!uri || !/^mongodb(?:\+srv)?:\/\/\S+$/.test(uri)) {
        throw new Error('Укажите валидный URI MongoDB аргументом или через MONGODB_URI');
      }
      await container.get<ImportOffers>(Component.ImportOffers).execute(path, uri);
      return;
    }
    case '--generate': {
      const count = Number(args[0]);
      if (args.length !== 3 || !/^\d+$/.test(args[0]) || !Number.isSafeInteger(count) || count < 1) {
        throw new Error('Укажите положительное целое число, путь и URL: --generate <n> <path> <url>');
      }
      await generateOffers(count, args[1], args[2]);
      console.log(chalk.cyan(`Сгенерировано предложений: ${count}. Файл: ${args[1]}`));
      return;
    }
    default:
      throw new Error(`Неизвестная команда: ${command}. Используйте --help.`);
  }
}

try {
  await main();
} catch (error) {
  console.error(chalk.red(`Ошибка: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`));
  process.exitCode = 1;
}
