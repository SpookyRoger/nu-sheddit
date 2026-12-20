# Nu Sheddit privacy and account behavior

Nu Sheddit reads Reddit pages to build the classic layout. This includes visible posts, comments, your displayed username and account indicators. Reddit scripts can see the rendered interface. Browser sync storage holds preferences. The old Reddit redirect uses session storage to prevent loops.

The upstream GitHub update request, download link and setting reset have been removed. Firefox checks GitHub Releases for updates to signed builds. GitHub can observe the requesting IP address, time and requested files.

Reddit pages and embedded media still make network requests. Inline video playback can fetch a video manifest from v.redd.it without credentials. Images, thumbnails and other media may contact the hosts named by Reddit.

Account integration is enabled by default. It delegates actions to Reddit's own controls, including votes, replies, editing, deletion, hiding posts and logging out. Disable it in extension options if you only want to read. With it off, Nu Sheddit’s voting arrows are decorative and pending votes are cancelled. Nu Sheddit leaves the native age confirmation for the reader. The separate adult-image setting controls how the extension displays media.

The GitHub Actions workflow sends the packaged extension to Mozilla for signing when a release tag is pushed. The signed extension and its update manifest are publicly downloadable. No Reddit profile or browser data is required for the build.
