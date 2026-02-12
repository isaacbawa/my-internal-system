# **App Name**: NewsDesk Command

## Core Features:

- Script Management: CRUD operations for teleprompter scripts with live editing and auto-save functionality using Server Actions.
- Teleprompter Controls: Adjustable scroll speed, font size, and line spacing via sliders, with persistent user preferences stored in localStorage.
- Keyboard Shortcuts: Enable keyboard controls (Spacebar to start/stop, Up/Down arrows to adjust speed) for hands-free operation.
- Pause Marker Detection: Highlight pause markers in the teleprompter script by detecting double line breaks and bolded words.
- Research Entry Management: Create, edit, and delete research entries with filtering by topic, tier, and verification status, utilizing Zod validation.
- Keyword Detection Engine: Parse RSS feeds, perform server-side keyword detection, and highlight matched keywords in feed items.
- AI-Powered News Summarizer: An AI tool for rapidly summarizing articles and producing briefings incorporating strategic keywords; an agent determines the level of relevance based on the config files to add to summary.

## Style Guidelines:

- Primary color: Deep navy blue (#1A237E) for a serious and trustworthy feel, appropriate for news and internal tools.
- Background color: Very light grey (#F5F5F5), almost white, to ensure a clean and modern appearance.
- Accent color: Muted teal (#4DB6AC) to provide subtle highlights without being distracting.
- Body and headline font: 'Inter', a sans-serif font for a modern, neutral, and readable user interface.
- Code font: 'Source Code Pro' for displaying code snippets.
- Use simple, professional line icons from a consistent set.
- Minimalist dashboard layout with a clean sidebar for navigation between Teleprompter, Research, and Monitor modules.