/* Tests for variadic-printf: every case is compared with the C library's printf
** (output bytes and return value). Built with AddressSanitizer and UBSan by
** `make test`. glibc prints "(nil)" for a NULL %p; ft_printf follows macOS and
** prints "0x0", so that one case has its own expected string. */
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include "ft_printf.h"

static int	g_pass, g_fail;
static char	g_out[1 << 16];

/* Run ft_printf with stdout sent to a temporary file; return what it wrote. */
#define CAPTURE(ret, call) do { \
	FILE *t_ = tmpfile(); int saved_ = dup(1); \
	fflush(stdout); dup2(fileno(t_), 1); \
	ret = call; \
	dup2(saved_, 1); close(saved_); \
	lseek(fileno(t_), 0, SEEK_SET); \
	long n_ = read(fileno(t_), g_out, sizeof g_out - 1); g_out[n_ < 0 ? 0 : n_] = 0; \
	fclose(t_); } while (0)

static void	check(const char *label, int got_ret, const char *want, int want_ret)
{
	if (got_ret == want_ret && strcmp(g_out, want) == 0)
		g_pass++;
	else
	{
		g_fail++;
		printf("FAIL %s\n  want [%s] ret %d\n  got  [%s] ret %d\n", label, want, want_ret, g_out, got_ret);
	}
}

/* Compare ft_printf(fmt, ...) with snprintf(fmt, ...). */
#define SAME(...) do { \
	char w_[4096]; int wr_ = snprintf(w_, sizeof w_, __VA_ARGS__); int r_; \
	CAPTURE(r_, ft_printf(__VA_ARGS__)); \
	check(#__VA_ARGS__, r_, w_, wr_); } while (0)

/* Expected output given explicitly. */
#define WANT(want, ...) do { int r_; \
	CAPTURE(r_, ft_printf(__VA_ARGS__)); \
	check(#__VA_ARGS__, r_, want, (int)strlen(want)); } while (0)

int	main(void)
{
	static const int	ints[] = {0, 1, -1, 9, 10, -10, 42, 2147483647, -2147483647, INT_MIN, 100000, -987654};
	static const unsigned	uints[] = {0, 1, 15, 16, 255, 256, 4095, 0xdeadbeef, UINT_MAX, 2147483648u};
	static const char	*strs[] = {"", "a", "hello", "with spaces", "tab\there", "new\nline", "%", "100%"};
	int		x = 0;
	char	buf[64];

	/* plain text and percent */
	SAME("");
	SAME("plain text");
	SAME("%%");
	SAME("100%% sure, %% at the end %%");
	SAME("trailing percent sign: %%%%");
	/* characters, including NUL, which counts as one written byte */
	for (int c = 1; c < 128; c++)
		SAME("[%c]", c);
	SAME("%c%c%c", 'a', 'b', 'c');
	{ int r; CAPTURE(r, ft_printf("[%c]", 0)); g_out[1] = g_out[1] ? 'X' : '0'; check("%c of NUL", r, "[0]", 3); }
	/* strings */
	for (size_t i = 0; i < sizeof strs / sizeof *strs; i++)
		SAME("<%s>", strs[i]);
	SAME("%s", (char *)NULL);
	SAME("%s and %s", "one", "two");
	memset(buf, 'z', sizeof buf - 1); buf[sizeof buf - 1] = 0;
	SAME("%s", buf);
	/* signed integers, both %d and %i */
	for (size_t i = 0; i < sizeof ints / sizeof *ints; i++)
	{
		SAME("%d", ints[i]);
		SAME("%i", ints[i]);
	}
	SAME("%d %i %d", INT_MIN, INT_MAX, 0);
	/* unsigned and hex */
	for (size_t i = 0; i < sizeof uints / sizeof *uints; i++)
	{
		SAME("%u", uints[i]);
		SAME("%x", uints[i]);
		SAME("%X", uints[i]);
	}
	SAME("%u", -1);
	SAME("%x %X", -42, -42);
	/* pointers */
	SAME("%p", (void *)&x);
	SAME("%p", (void *)1);
	SAME("%p", (void *)ULONG_MAX);
	SAME("%p %p", (void *)main, (void *)buf);
	WANT("0x0", "%p", NULL);
	/* everything together, many arguments */
	SAME("%c|%s|%p|%d|%i|%u|%x|%X|%%", 'Z', "str", (void *)&x, -5, 6, 7u, 255u, 255u);
	SAME("%d %d %d %d %d %d %d %d %d %d %d %d", 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12);
	SAME("%s%s%s%s%s", "a", "b", "c", "d", "e");
	printf("%d/%d checks passed\n", g_pass, g_pass + g_fail);
	return (g_fail != 0);
}
