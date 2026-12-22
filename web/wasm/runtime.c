/*
** The smallest runtime the library needs in WebAssembly: malloc, free and write.
** malloc is a first-fit free list over memory grown with memory.grow, with an
** 8-byte header per block, so the page can show live allocations and catch
** leaks. write() is imported from JavaScript, which prints fd 1 and 2.
*/
#include <stddef.h>

typedef struct s_block { size_t size; int used; struct s_block *next; } t_block;

extern unsigned char	__heap_base;
static t_block			*g_head;
static size_t			g_live;
static size_t			g_live_bytes;
int						errno;

__attribute__((import_module("env"), import_name("js_write")))
long	js_write(int fd, const void *buf, size_t n);

long	write(int fd, const void *buf, size_t n) { return (js_write(fd, buf, n)); }

static size_t	align(size_t n) { return ((n + 7) & ~(size_t)7); }

static t_block	*grow(size_t size)
{
	static unsigned char	*top;
	size_t					need;
	t_block					*b;

	if (!top)
		top = (unsigned char *)align((size_t)&__heap_base);
	need = (size_t)top + sizeof(t_block) + size;
	while (need > __builtin_wasm_memory_size(0) * 65536)
		if (__builtin_wasm_memory_grow(0, 1) == (size_t)-1)
			return (NULL);
	b = (t_block *)top;
	top += sizeof(t_block) + size;
	*b = (t_block){size, 0, NULL};
	return (b);
}

void	*malloc(size_t size)
{
	t_block	*b;
	t_block	**link;

	size = align(size ? size : 1);
	link = &g_head;
	for (b = g_head; b; b = b->next)
	{
		if (!b->used && b->size >= size)
			break ;
		link = &b->next;
	}
	if (!b)
	{
		b = grow(size);
		if (!b)
			return (NULL);
		*link = b;
	}
	b->used = 1;
	g_live++;
	g_live_bytes += b->size;
	return (b + 1);
}

void	free(void *ptr)
{
	t_block	*b;

	if (!ptr)
		return ;
	b = (t_block *)ptr - 1;
	if (!b->used)
		return ;
	b->used = 0;
	g_live--;
	g_live_bytes -= b->size;
}

size_t	live_allocations(void) { return (g_live); }
size_t	live_bytes(void) { return (g_live_bytes); }
