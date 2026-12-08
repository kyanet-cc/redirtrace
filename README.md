# redirtrace

Follow a URL's redirects one hop at a time and see every status code, target and timing. Node 18+, no dependencies, one file.

```
$ node redirtrace.mjs http://github.com
 1. 301  http://github.com  (71 ms)
 2. 200  https://github.com/  (63 ms)

1 redirect, final 200
```

Useful for debugging a vanity domain, a trailing slash or `www` redirect, an http to https upgrade, a login bounce, or a redirect loop that `curl -L` just reports as "too many redirects".

## Use

```
redirtrace <url> [--head] [--json]
```

- A bare host like `example.com` is treated as `https://example.com`.
- `--head` sends HEAD requests instead of GET. Some servers answer HEAD differently, so compare if something looks odd.
- `--json` prints the hops and a `downgrade` flag.
- Stops after 15 hops, on a loop, or on a network error. Exit code is `1` when the chain ends in an error.
- Prints a warning when a chain goes from `https` back to `http`.

Redirects are never followed automatically: every hop is a real request that you see, so do not point it at URLs that have side effects. Cookies are not kept between hops.

As a module:

```js
import { trace } from "./redirtrace.mjs";
const hops = await trace("http://example.com");
```

## Tests

```
node test.mjs
```

## License

MIT. Made by [Kyanet](https://kyanet.cc).
