#!/usr/bin/env node
import { main } from '../src/cli.js';
main(process.argv.slice(2)).catch((e) => { console.error(`\n  worstuser could not finish: ${e.message.split('\n')[0]}\n`); process.exitCode = 2; });
