/* Freestanding stand-in: write() goes to JavaScript (see alloc.c). */
#ifndef UNISTD_H
# define UNISTD_H
# include <stddef.h>
typedef long	ssize_t;
ssize_t	write(int fd, const void *buf, size_t n);
#endif
