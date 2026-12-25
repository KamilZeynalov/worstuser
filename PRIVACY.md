# Privacy

worstuser runs on your computer. There is no worstuser server, no account and no analytics. The author receives nothing.

- **What it reads:** the page at the address you give it, in the Chrome or Edge on your machine. With `--storage-state` it also uses the login file you point it to.
- **What it stores:** screenshots, short pieces of page text, selectors and measurements, in a report folder in your project. If the page shows personal data, the report shows it too. Test with made-up data, keep the folder out of git, and delete it when you are done.
- **What leaves your machine:** nothing is sent by worstuser. The page you test makes its own requests, as in any browser. `npx` downloads the package from the npm registry. If you use the GitHub Action, the report is attached to your own workflow run and a comment goes to your own pull request.
- **With Claude:** when Claude runs the plugin, it reads the report to help you. That is covered by your agreement with Anthropic.

Questions: [open an issue](https://github.com/KamilZeynalov/worstuser/issues).
