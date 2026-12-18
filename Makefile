# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: msousa <mlrcbsousa@gmail.com>              +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2021/04/21 22:31:25 by msousa            #+#    #+#              #
#    Updated: 2021/04/22 10:44:55 by msousa           ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

CFLAGS	= -Wall -Wextra -Werror
CC			= gcc
RM			= rm -f
AR			= ar rcs
LIBFT		= libft
INC			= -I includes -I ${LIBFT}/include

NAME		= libftprintf.a

SRCS		= ft_printf.c $(wildcard srcs/*.c)
# libft 2 ships its own copy of ft_printf; this project's sources replace it.
LIBFT_SRCS	= $(filter-out ${LIBFT}/src/print/ft_printf%.c,$(sort $(wildcard ${LIBFT}/src/*/*.c)))
# what the tests and the browser build link: no file reading
LIBFT_PURE	= $(filter-out ${LIBFT}/src/file/% ${LIBFT}/src/string/get_next_line.c,${LIBFT_SRCS})

OBJS		= ${SRCS:.c=.o} ${LIBFT_SRCS:.c=.o}

${NAME}: 	${OBJS}
					${AR} $@ $^

%.o:%.c
					${CC} ${CFLAGS} ${INC} -c $< -o $@

all: 			${NAME}

clean:
					${RM} ${OBJS}

fclean: 	clean
					${RM} ${NAME} tests/run tests/run32

re: 			fclean all

test:		## tests/test.c against the C library's printf, with AddressSanitizer and UBSan
					${CC} ${CFLAGS} -Wno-format -g -fsanitize=address,undefined -fno-sanitize-recover=undefined \
						${INC} tests/test.c ${SRCS} ${LIBFT_PURE} -o tests/run
					./tests/run

test32:		## the same tests as a 32-bit build, where va_list is a plain pointer (needs gcc-multilib)
					${CC} -m32 ${CFLAGS} -Wno-format -g ${INC} tests/test.c ${SRCS} \
						${LIBFT_PURE} -o tests/run32
					./tests/run32

web:		## browser playground: the C compiled to WebAssembly (needs clang)
					cd web && npm ci && npm run build

docs:		web  ## docs site in site/ (playground at /demo/)
					cd website && npm ci && npm run build
					rm -rf site && cp -r website/out site

docs-serve:	web  ## live-reload docs at http://localhost:3000
					cd website && npm ci && npm run dev

e2e:		docs  ## Playwright on the built site (SITE_URL=... for the live one)
					cd web && npx playwright test

libft-sync:	## vendor libft release V (make libft-sync V=2.1.0); never edit libft/ by hand
					sh libft/sync.sh ${V}

help:		## list targets
					@grep -E '^[a-z0-9-]+:.*##' Makefile | sed 's/:.*##/\t/' | expand -t 14

.PHONY: 	re clean fclean all test test32 web docs docs-serve e2e libft-sync help
