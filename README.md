# Crawler

![A pixel caterpillar eats the word Crawler, letter by letter, then turns into a butterfly](docs/crawler.gif)

Pixel insects that eat the text on your page. They bite holes in the real letters, in any font, size or colour, and the text can grow back. One file, no dependencies.

**[Open the live demo](https://0xaxeloweth.github.io/crawler/)**

## Start

Copy [`crawler.js`](crawler.js) into your project.

```html
<h1>Hello there</h1>

<script src="crawler.js"></script>
<script type="module">
  const title = document.querySelector('h1');

  await crawler.eat(title, { bug: 'ants' });   // resolves when the last bit is gone
  await crawler.restore(title);                // grows it back
</script>
```

## Insects

| `bug` | How it eats |
|---|---|
| `caterpillar` | Gets longer with every bite, then turns into a butterfly and flies off |
| `ants` | A colony cuts pieces out and carries them home |
| `ladybug` | A few of them share the text and graze |
| `beetle` | Rolls the letters into a ball that keeps growing |
| `moth` | Flutters around and bites round holes |
| `hopper` | Jumps from letter to letter |

## UI examples

![Twelve interface examples, each with insects eating part of the text](docs/ui.gif)

Each example is one HTML file in [`ui/`](ui). Copy it together with `kit.css`, `kit.js`, `scenery.js` and `crawler.js`. `scenery.js` draws the moving pixel landscapes and the small pictures; its first comment shows how to use it on its own.

| Example | What the insects do |
|---|---|
| [Save the sentence](https://0xaxeloweth.github.io/crawler/ui/game.html) | A game: squash them before the text is gone |
| [Loader](https://0xaxeloweth.github.io/crawler/ui/loader.html) | Eat as much of the word as has loaded |
| [Page not found](https://0xaxeloweth.github.io/crawler/ui/404.html) | Carry the number away |
| [To-do list](https://0xaxeloweth.github.io/crawler/ui/todo.html) | Eat a task when you tick it |
| [Hold to delete](https://0xaxeloweth.github.io/crawler/ui/delete.html) | Eat while you hold; let go and the name grows back |
| [Discount](https://0xaxeloweth.github.io/crawler/ui/price.html) | Eat the old price |
| [Countdown](https://0xaxeloweth.github.io/crawler/ui/countdown.html) | Eat each number in turn |
| [Password field](https://0xaxeloweth.github.io/crawler/ui/password.html) | Eat what you typed when you hide it |
| [Notifications](https://0xaxeloweth.github.io/crawler/ui/toast.html) | Act as the timer, and wait while you point at a message |
| [Unsend a message](https://0xaxeloweth.github.io/crawler/ui/unsend.html) | Take back what you said |
| [Read once](https://0xaxeloweth.github.io/crawler/ui/note.html) | Remove a note after you read it |
| [Code editor](https://0xaxeloweth.github.io/crawler/ui/editor.html) | Put a real bug in the code |

These are interface examples with sample data. Hiding a password or a note here is an animation, not a security feature.

## API

| | |
|---|---|
| `crawler.eat(el, options)` | Eat all the text. Returns a promise |
| `crawler.restore(el, seconds)` | Grow it back. Returns a promise |
| `crawler.clear(el)` | Remove the insects and show the text at once. Call it before you change the text |
| `crawler.meal(el, options)` | Control a meal step by step, see below |
| `crawler.portrait(bug, scale)` | A still picture of an insect, as a canvas |

| Option | |
|---|---|
| `bug` | One of the six names above. Default `ladybug` |
| `count` | How many come |
| `duration` | Roughly how many seconds the whole text should last |
| `size` | Size of the insects, in CSS pixels per sprite pixel |
| `squash` | `true` lets people click insects away |
| `respawn` | `false` stops new ones from coming after the last is squashed |
| `onsquash` | Called with the insect's name |
| `pad` | How far around the element they can walk, in pixels. Default 80 |

```js
const meal = crawler.meal(el, { bug: 'caterpillar' });

meal.to(0.4);          // eat 40% of the ink, then wait
meal.paused = true;    // everyone stops
await meal.to(1);      // finish
```

## Good to know

- The words stay in the page while they are eaten, so screen readers, search and copying still work. If eaten text should really be gone, remove it when the promise resolves.
- With reduced motion turned on, the text disappears and comes back without insects.
- Insects need room: they walk in from outside the element, and a parent with `overflow: hidden` cuts them off.
- Input fields can't be eaten directly. [`ui/password.html`](ui/password.html) shows how to lay a copy on top.
- Drawing stops when nobody is eating.

## License

[MIT](LICENSE)
