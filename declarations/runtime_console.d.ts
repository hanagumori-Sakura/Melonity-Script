interface Console {
	log(...args: any[]): void;
	warn(...args: any[]): void;
	error(...args: any[]): void;
	info(...args: any[]): void;
	debug(...args: any[]): void;
}

declare const console: Console;
