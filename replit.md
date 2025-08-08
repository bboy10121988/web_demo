# UltraNeuron - Medical Dictation Application

## Overview
UltraNeuron is a medical dictation application that enables healthcare professionals to record audio dictations, automatically transcribe them using AI, and generate structured medical reports based on customizable prompt templates. Its purpose is to automate the report writing process, significantly saving time and improving efficiency for medical professionals. The project aims to be an AI writing assistant for physicians, transforming spoken words into reports in seconds.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- Modern design with React 18, Vite, Shadcn/ui (Radix UI primitives), and Tailwind CSS with a custom medical theme.
- Clean, single-column layout with sections (Transcription, Generated Report, AI Feedback) stacked vertically for optimal workflow and screen utilization.
- Consistent typography, enhanced section borders, and universal hover shadow effects for a professional appearance.
- Comprehensive Chinese interface localization for all titles, labels, messages, and guidance.
- Visual feedback systems including dynamic progress indicators, success notifications, and smooth scrolling for improved user attention.
- Redesigned login and registration pages with modern dual-column layouts, integrated brain icon, and improved input field styling.
- Simplified mobile interface with enlarged recording controls accessible via QR code for remote microphone functionality.
- Tutorial modal with a step-by-step guide and a professional medical image for user onboarding.

### Technical Implementations
- **Frontend**: React 18 with TypeScript, Vite, Wouter for routing, TanStack Query for server state, custom `useAudioRecorder` hook using Web Audio API.
- **Backend**: Express.js with TypeScript, ES modules, RESTful API, Multer for file uploads.
- **Database**: PostgreSQL with Drizzle ORM, hosted on Neon Database.
- **AI Integration**: OpenAI API (Whisper for transcription, GPT-4o for report generation).
- **Core Features**:
    - **Audio Recording**: Real-time recording, format conversion, compression, duration tracking, support for WAV, MP3, WebM, OGG.
    - **Transcription**: Automatic speech-to-text, editable transcription interface, workflow state tracking.
    - **Report Generation**: AI-powered using GPT-4o, customizable prompt templates, plain-text structured output.
    - **Template Management**: CRUD operations, categorization, active/inactive states, default templates, AI-guided template creation wizard (9-step questionnaire).
    - **Abbreviation System**: AI automatically expands user-defined abbreviations in transcriptions and reports.
    - **AI Feedback**: Voice and text input for improving generated reports or modifying prompt templates.
    - **Mobile Dictation**: Touch-optimized interface for recording audio via phone, with real-time transcription and report generation synced to desktop via Server-Sent Events (SSE).
    - **Authentication**: Multi-user system using Replit Auth with Google login support, user-isolated template/dictation storage, and automatic template distribution for new users.
    - **Clipboard Functionality**: Robust auto-copy of generated reports to clipboard with multiple fallbacks and clear user feedback.

### System Design Choices
- Focus on performance with optimized OpenAI parameters, combined transcription/generation endpoints, and efficient audio processing.
- Emphasis on user-friendliness with simplified interfaces, unified button styling, and clear workflow guidance.
- Robust data flow: recording → upload → transcription → generation → export.
- Scalable architecture leveraging serverless PostgreSQL and cloud deployment platforms.
- Default to GPT-4o model for consistent high-quality output, eliminating user complexity of model selection.
- Standardized radiology report prompt for consistent report structure and quality.

## External Dependencies

### Production Dependencies
- **Audio Processing**: Browser Web Audio API, Multer
- **AI Services**: OpenAI API (Whisper, GPT-4o)
- **Database**: PostgreSQL (via Neon Database), Drizzle ORM
- **UI Library**: Shadcn/ui
- **Validation**: Zod, Drizzle-Zod
- **Authentication**: Replit Auth
```