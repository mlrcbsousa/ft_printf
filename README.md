# variadic-printf

printf written from scratch in C: it walks the format string, hands each conversion to a small function from a lookup table, and reads the next argument off the variadic list. It supports `%c %s %p %d %i %u %x %X %%` and returns the number of bytes written. The entry point is `ft_printf()` and the build produces `libftprintf.a`.

> Personal learning project: variadic functions and number formatting in C.

**[Try any format in the browser](https://mlrcbsousa.github.io/variadic-printf/demo/)** (the real C, compiled to WebAssembly) · **[Documentation](https://mlrcbsousa.github.io/variadic-printf/)**

[![Tests](https://github.com/mlrcbsousa/variadic-printf/actions/workflows/test.yml/badge.svg)](https://github.com/mlrcbsousa/variadic-printf/actions/workflows/test.yml)
[![Docs](https://github.com/mlrcbsousa/variadic-printf/actions/workflows/pages.yml/badge.svg)](https://github.com/mlrcbsousa/variadic-printf/actions/workflows/pages.yml)

![The playground: a format, its arguments, and ft_printf's output next to printf](docs/assets/playground.png)

## Quick start

```bash
make          # libftprintf.a, the vendored c-stdlib (libft/) included
make test     # every case against the C library's printf, with AddressSanitizer and UBSan
make test32   # the same as a 32-bit build (needs gcc-multilib)
make help     # all targets
```

```c
#include "ft_printf.h"

int main(void)
{
    ft_printf("%s has %d items at %p\n", "cart", 3, (void *)0x1000);
}
```

```bash
cc main.c -I includes -I libft/include -L . -lftprintf
```

## Conversions

| | Prints |
|---|---|
| `%c` | a character |
| `%s` | a string, `(null)` for NULL |
| `%p` | a pointer in hex with `0x` |
| `%d` `%i` | a signed int |
| `%u` | an unsigned int |
| `%x` `%X` | an unsigned int in lower or upper case hex |
| `%%` | a percent sign |

## Tests

`make test` compares 210 cases with `snprintf`, byte for byte and by return value. CI runs it as 64-bit and 32-bit builds, and Playwright runs the WebAssembly build in the browser. The WebAssembly build is where a `va_list` bug showed up: passed by value, it worked on x86_64 and repeated the first argument everywhere else.

## AI usage

An AI assistant helped with the documentation, the tests, the browser playground and explanations of the code.
