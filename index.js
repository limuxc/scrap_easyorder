#!/usr/bin/env node
const yargs = require('yargs');
const { hideBin } = require('yargs/helpers');
const { exportFeed } = require('./lib/exporter');

const argv = yargs(hideBin(process.argv))
  .usage('Usage: $0 --url <feed_url> [--out <file.xlsx>]')
  .option('url', { type: 'string', describe: 'Feed URL', demandOption: true })
  .option('out', { type: 'string', describe: 'Output Excel file', default: 'products.xlsx' })
  .help()
  .argv;

(async () => {
  try {
    await exportFeed(argv.url, argv.out);
    console.log(`Export complete -> ${argv.out}`);
  } catch (err) {
    console.error('Failed to export feed:', err.message || err);
    process.exit(2);
  }
})();
