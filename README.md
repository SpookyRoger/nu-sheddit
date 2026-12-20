# Nu Sheddit

This Firefox extension renders modern Reddit in a classic layout. It is a derivative of [Sheddit](https://github.com/kookaburrabarrel/sheddit) 0.66.1, based on commit `20707c4`. The original history and [GPLv3 licence](LICENSE) are preserved. The upstream engineering notes and changelog describe the original project.

Nu Sheddit has its own Firefox ID. Disable the original extension before enabling this one to avoid having two renderers on the same page. Firefox keeps their preferences separate.

## Install or update

Download the signed `.xpi` from the [latest release](https://github.com/SpookyRoger/nu-sheddit/releases/latest). In Firefox, open `about:addons`, choose the gear menu and select **Install Add-on From File**. The GitHub source ZIP is for developers.

Firefox checks the [update manifest](https://github.com/SpookyRoger/nu-sheddit/releases/latest/download/updates.json) and installs newer signed versions when automatic updates are enabled. To check immediately, choose **Check for Updates** from the gear menu. Both links become available after the first signed release.

## Build and sign

Pushes to `main` run the fast tests, check both archives and lint the Firefox package on a GitHub-hosted runner. Signing runs only for release tags.

1. Set up an [AMO developer account and API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/).
2. Add the issuer as `AMO_JWT_ISSUER` and the secret as `AMO_JWT_SECRET` in [Actions repository secrets](https://github.com/SpookyRoger/nu-sheddit/settings/secrets/actions). Keep them out of Git. Restrict tag creation and workflow changes to trusted maintainers.
3. Once the main build passes, push a new tag such as `git tag v1.0.0 && git push origin v1.0.0`. Use a higher three-part version for each release.

The tag supplies the packaged version. The workflow sends the readable extension files to Mozilla for unlisted signing, then attaches the returned XPI to a GitHub release. It needs permission to write repository contents. Mozilla may require account setup or review. Check the AMO developer dashboard if a submission times out before retrying.

## How releases work

The release job publishes the signed XPI and `updates.json` together on GitHub Releases. Each feed entry includes the add-on ID, version, HTTPS download URL and SHA-256 hash of the signed XPI. The job downloads both assets without credentials and compares them to the staged files. Keep the Firefox ID and repository URL stable. For a rollback, restore the desired code and release it under a higher version.

## Local checks

Use Node 24, npm, zip and unzip. From the repository root run

```sh
npm ci --ignore-scripts
npm run test:fast
node ci/test.js
node package-extension.js
node package-extension.js --check
```

With Firefox and geckodriver installed, run `npm run test:firefox` to exercise the temporary extension against local fixtures. For manual debugging, load `dist/sheddit-firefox.zip` temporarily from `about:debugging`. See [privacy and account behavior](PRIVACY.md).
