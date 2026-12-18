/* Stand-in for the browser build: libft.h includes it, the playground never opens files. */
#ifndef FCNTL_H
# define FCNTL_H
# define O_RDONLY 0
int	open(const char *path, int flags, ...);
#endif
