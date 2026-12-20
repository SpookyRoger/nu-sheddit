# Nu Sheddit

This Firefox extension renders modern Reddit in a classic layout. It is a private derivative of [Sheddit](https://github.com/kookaburrabarrel/sheddit) 0.66.1, based on commit `20707c4`. The original history and [GPLv3 licence](LICENSE) are preserved. The upstream engineering notes and changelog describe the original project.

Nu Sheddit has its own Firefox ID. Disable the original extension before enabling this one to avoid having two renderers on the same page. Firefox keeps their preferences separate.

## Install or update

Download the signed `.xpi` from [Releases](https://github.com/SpookyRoger/nu-sheddit/releases) while signed in to GitHub. In Firefox, open `about:addons`, choose the gear menu and select **Install Add-on From File**. Repeat with a newer signed version to update. The source ZIP on GitHub is not installable as a signed extension.

## Build and sign

Pushes to `main` run the fast tests, check both archives and lint the Firefox package on a GitHub-hosted runner. Signing runs only for release tags.

1. Set up an [AMO developer account and API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/).
2. Add the issuer as `AMO_JWT_ISSUER` and the secret as `AMO_JWT_SECRET` in [Actions repository secrets](https://github.com/SpookyRoger/nu-sheddit/settings/secrets/actions). Keep them out of Git. Restrict tag creation and workflow changes to trusted maintainers.
3. Once the main build passes, push a new tag such as `git tag v1.0.0 && git push origin v1.0.0`. Use a higher three-part version for each release.

The tag supplies the packaged version. The workflow sends the readable extension files to Mozilla for unlisted signing, then attaches the returned XPI to a GitHub release. It needs permission to write repository contents. Mozilla may require account setup or review. Check the AMO developer dashboard if a submission times out before retrying.

## Optional automatic updates

The default build uses manual installation. Firefox cannot fetch private GitHub assets anonymously. For native automatic updates, set the Actions variable `UPDATE_BASE` to a stable HTTPS directory accessible to Firefox without signing in. A LAN host with a trusted certificate works. Never include credentials in this URL.

For each release, copy the versioned XPI there first, then the generated `updates.json`. The workflow attaches both files to the private release when the variable is configured. Install the first signed build containing the URL manually. Keep the add-on ID and update URL stable. Anyone with access to the endpoint can download the extension.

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
