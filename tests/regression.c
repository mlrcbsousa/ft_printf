#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "ft_printf.h"

/* Captures ft_printf's stdout through a pipe and compares it with want */
static int	check(const char *want, int got_len, int fd, int saved)
{
	char	buf[256];
	ssize_t	n;

	fflush(stdout);
	dup2(saved, STDOUT_FILENO);
	n = read(fd, buf, sizeof(buf) - 1);
	buf[n < 0 ? 0 : n] = '\0';
	if (strcmp(buf, want) == 0 && got_len == (int)strlen(want))
		return (printf("  ok    [%s]\n", want), 0);
	return (printf("  FAIL  got [%s] (%d), want [%s]\n", buf, got_len, want), 1);
}

#define CHECK(want, ...) do { \
	int p[2]; int saved = dup(STDOUT_FILENO); int len; \
	fflush(stdout); pipe(p); dup2(p[1], STDOUT_FILENO); close(p[1]); \
	len = ft_printf(__VA_ARGS__); \
	fails += check(want, len, p[0], saved); close(p[0]); close(saved); \
} while (0)

int	main(void)
{
	int	fails;

	fails = 0;
	CHECK("1-2-hi|ff", "%d-%d-%s|%x", 1, 2, "hi", 255);
	CHECK("a b c", "%c %c %c", 'a', 'b', 'c');
	CHECK("-42 42 2A 100%", "%i %u %X %d%%", -42, 42u, 42, 100);
	CHECK("(null) x", "%s %c", (char *)NULL, 'x');
	return (fails != 0);
}
