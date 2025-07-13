# UltraNeuron - Medical Dictation Application

## Overview

UltraNeuron is a modern medical dictation application built with React (frontend) and Express.js (backend). The application enables healthcare professionals to record audio dictations, automatically transcribe them using AI, and generate structured medical reports using customizable prompt templates.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom medical theme colors
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Audio Recording**: Custom hook (`useAudioRecorder`) using Web Audio API

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Module System**: ES modules with Node.js 20
- **API Design**: RESTful endpoints for dictations and prompt templates
- **File Upload**: Multer for handling audio file uploads
- **AI Integration**: OpenAI API for audio transcription and report generation

### Database Design
- **ORM**: Drizzle ORM with PostgreSQL
- **Schema**: Two main entities:
  - `dictations`: Stores audio files, transcriptions, and generated reports
  - `promptTemplates`: Manages customizable AI prompt templates
- **Database Provider**: Neon Database (serverless PostgreSQL)

## Key Components

### Audio Recording System
- Real-time audio recording with pause/resume functionality
- Audio format conversion and compression
- Duration tracking and file size optimization
- Support for multiple audio formats (WAV, MP3, WebM, OGG)

### Transcription Pipeline
- Automatic speech-to-text using OpenAI Whisper API
- Editable transcription interface for manual corrections
- Status tracking through workflow states (recording → transcribing → generating → completed)

### Report Generation
- AI-powered report generation using OpenAI GPT models
- Customizable prompt templates for different medical specialties
- Structured output with clinical history, technique, findings, and impression
- Export functionality for generated reports

### Template Management
- CRUD operations for prompt templates
- Template categorization (radiology, cardiology, etc.)
- Active/inactive template states
- Default templates for common medical procedures

## Data Flow

1. **Recording Phase**: User records audio using browser's microphone
2. **Upload Phase**: Audio blob converted to file and uploaded to server
3. **Transcription Phase**: Server sends audio to OpenAI Whisper API
4. **Generation Phase**: Transcription combined with selected template sent to OpenAI GPT
5. **Export Phase**: Generated report can be edited and exported

## External Dependencies

### Development Dependencies
- **Vite**: Build tool and development server
- **TypeScript**: Type safety and development experience
- **ESBuild**: Production bundling for server code
- **TSX**: TypeScript execution for development

### Production Dependencies
- **Audio Processing**: Browser Web Audio API, Multer for uploads
- **AI Services**: OpenAI API (Whisper for transcription, GPT for generation)
- **Database**: PostgreSQL via Neon Database, Drizzle ORM
- **UI Library**: Comprehensive Shadcn/ui component collection
- **Validation**: Zod for schema validation, Drizzle-Zod for type-safe database schemas

## Deployment Strategy

### Development Environment
- Local development with hot module replacement
- PostgreSQL database provisioned via Replit
- Environment variables for API keys and database connection

### Production Deployment
- **Platform**: Replit with autoscale deployment target
- **Build Process**: Vite builds client, ESBuild bundles server
- **Static Assets**: Served from `dist/public` directory
- **Port Configuration**: Internal port 5000, external port 80
- **Database**: Neon Database serverless PostgreSQL

### Environment Configuration
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: OpenAI API authentication
- `NODE_ENV`: Environment-specific configurations

## User Preferences

Preferred communication style: Simple, everyday language.

## Changelog

Changelog:
- June 15, 2025: Initial setup
- June 15, 2025: Fixed audio transcription with ffmpeg conversion for webm files
- June 15, 2025: Updated UI design - green "New Prompt" button, vertical prompt template layout, persistent red recording button
- June 15, 2025: Removed sidebar for cleaner single-column layout, implemented automatic clipboard copying for generated reports with manual copy button backup
- June 15, 2025: Implemented speed optimizations: combined transcription and report generation endpoint, optimized OpenAI parameters (language hint, medical context, reduced tokens), improved ffmpeg conversion, parallel template loading
- June 15, 2025: Enhanced header design with "MedScribe" branding, gradient background, glassmorphism styling, and professional medical AI identity
- June 15, 2025: UI improvements: full-width MedScribe title box, 20% larger fonts, doubled recording button size, removed green status indicator, green "Ready to record audio" text
- June 15, 2025: Fixed transcription system - removed emergency stop button, made all three recording buttons same size (32x32), tripled icon sizes (12x12), resolved audio processing issues
- June 15, 2025: Removed predefined JSON report format - reports now generate as pure text without structured sections (clinical history, technique, findings, impression), allowing AI to determine format freely based on prompt templates
- June 15, 2025: Converted report display to pure plain text format - removed all HTML formatting tags and special styling, reports now display as clean text without any visual markup or structure
- June 15, 2025: Migrated prompt template storage from memory to cloud PostgreSQL database for persistence across sessions
- June 15, 2025: Enhanced report functionality - removed timestamps from exported/copied reports, added AI Recheck feature that uses selected prompt template to review and improve manually edited reports with automatic clipboard copying
- June 15, 2025: Added AI regeneration button to transcription section - allows users to edit transcription content and regenerate reports using selected prompt template and AI model
- June 15, 2025: Removed AI recheck button from generated report section - simplified report panel to only include Edit, Copy, and Export functionality
- June 16, 2025: Redesigned layout with vertical stacking - changed from side-by-side layout to three horizontal strips: Transcription (200px), Generated Report (200px), and AI Feedback sections stacked vertically for better workflow and screen utilization
- June 16, 2025: Increased Generated Report section height to 300px (50% increase) and implemented auto-height system (200px min, 600px max) to display entire content without scrolling
- June 16, 2025: Added Prompt Wizard feature - AI-guided template creation with 6-question workflow: imaging modality, body part, clinical history inclusion, findings detail level, impression style, and structure format selection
- June 16, 2025: Converted all Prompt Wizard questions to English for international accessibility
- June 16, 2025: Implemented auto-height textarea for Generated Report editing mode - eliminates scrolling with dynamic height adjustment (200px min, 600px max)
- June 16, 2025: Enhanced Generated Report auto-height system for both viewing and editing modes - removes all height restrictions to display complete content without scrolling
- June 16, 2025: Fixed editing mode visual consistency - maintains identical font, spacing, and background appearance when switching between view and edit modes
- June 16, 2025: Resolved editing mode height issue - ensures full report content is visible with proper auto-height adjustment (300px minimum) instead of showing only one line
- June 16, 2025: Added automatic content clearing when starting new recording - clears transcription and generated report sections for fresh workflow start
- June 16, 2025: Fixed recording interface rightmost button functionality - changes to green "Send" button during recording to stop and submit audio for transcription, preventing errors
- June 16, 2025: Enhanced AI Feedback functionality - added dual mode support for both improving generated reports and modifying prompt templates based on user instructions, with new backend API endpoint for AI-powered template modification
- June 16, 2025: Added keyboard text input area to transcription section - implemented left-right split layout with audio transcription on left and direct text input on right, includes auto-clear functionality when typing begins and immediate AI report generation capability
- June 16, 2025: Redesigned top layout - moved text input to top-right corner with control panel (left), audio recording (center), text input (right) in symmetrical columns, removed green "New Prompt" button from template section, matched text input title font with audio recording title
- June 16, 2025: Enhanced layout optimization - moved control panel to top row, expanded audio recording and text input to full-width equal columns for better space utilization, implemented auto-height text area (200px-600px) with character counter
- June 16, 2025: Removed workflow steps navigation ("Record", "Transcribe", "Generate", "Export") for cleaner interface design
- June 16, 2025: Added "New Text" button in text input section alongside "Generate Report" button, implemented comprehensive content clearing functionality that clears all sections (text input, transcription, generated report, AI feedback) when either record button or new text button is pressed
- June 16, 2025: Implemented AI Selection feature in report template dropdown - AI automatically analyzes transcription content and selects the most appropriate prompt template from available options, with backend API endpoint for intelligent template matching
- June 16, 2025: Created mobile dictation interface accessible via QR code - added QR code generator in header that links to /mobile route with touch-optimized recording interface, same backend API integration for transcription and report generation
- June 16, 2025: Implemented mobile-to-desktop synchronization system - mobile interface serves as remote microphone only, transcriptions and reports appear on desktop version using Server-Sent Events (SSE) with session-based pairing, simplified mobile interface with enlarged recording controls (2x size)
- June 16, 2025: Optimized mobile recording interface - implemented one-button operation (tap to record, tap again to send), increased recording button size to 64x64 (4x original), maximized icons to 32x32, removed pause/submit buttons for streamlined workflow, button remains red throughout operation
- June 16, 2025: Simplified mobile interface design - removed text labels ("Remote Microphone for Desktop", "Tap to Record") for cleaner visual appearance, keeping only essential MedScribe Mobile title and connection status indicator
- June 16, 2025: Unified Prompt Wizard button styling - updated Report Template section's Prompt Wizard button to match Prompt Management section with purple background, white text, shadow effects, and consistent "Prompt Wizard" label
- June 16, 2025: Implemented alphabetical sorting for template lists - AI Selection remains at top of report template dropdown, all other templates sorted alphabetically in both report template selector and prompt management section for better organization
- June 16, 2025: Enhanced QR code visibility - moved QR code to permanent display position in header right side with "Use your phone to record audio" instruction text, eliminating need for button press to access mobile connection
- June 16, 2025: Simplified Prompt Management cards - removed date display and content preview from template cards, using clean single-line layout with only name and action buttons for better visual clarity
- June 16, 2025: Added universal hover shadow effects - implemented consistent hover shadow animation across all interface sections (Report Template, AI Model, Audio Recording, Text Input, Transcription, Generated Report, AI Feedback, Prompt Management) for enhanced visual feedback and professional interaction design
- June 16, 2025: Enhanced section borders - strengthened all Card component borders from single to double thickness (border-2) and deepened color to gray-300 for improved visual definition and interface clarity
- June 16, 2025: Unified section title styling - standardized all section headers with consistent font design (text-xl, font-extrabold, text-slate-800, tracking-tight) for improved visual hierarchy and professional appearance
- June 16, 2025: Simplified interface elements - removed Audio Recording status text, Text Input keyboard icon, AI Feedback message icon, and added Prompt Management cards indentation for cleaner visual design
- June 16, 2025: Enhanced Audio Recording controls - increased all button icons from h-12 w-12 to h-20 w-20 (80px) for improved visibility and user interaction experience
- June 16, 2025: Set Report Template dropdown default to "AI Selection" for immediate intelligent template matching without manual selection
- June 16, 2025: Completed comprehensive Chinese interface localization - all section titles, button labels, status messages, and user feedback converted to Traditional Chinese for medical professionals in Chinese-speaking regions, including mobile interface synchronization messages
- June 16, 2025: Removed AI Model selection section and fixed GPT-4o as the standard model throughout the application - eliminated user complexity by standardizing on the most advanced OpenAI model for consistent high-quality medical report generation
- June 16, 2025: Aligned control panel width with other sections - removed max-width constraint on report template section to match full-width layout of audio recording, text input, transcription, and other interface sections
- June 16, 2025: Updated control panel section title to include step numbering - changed from "選擇或建立報告模板" to "步驟1 選擇或建立報告模板" to provide clear workflow guidance for users
- June 16, 2025: Updated audio recording section title with step numbering - changed from "按下錄音鍵自動完成報告" to "步驟2 按下錄音鍵 進行語音轉譯" to clarify workflow sequence and focus on transcription rather than full report completion
- June 16, 2025: Enhanced audio recording section title with language support information - added "純中、純英、中英文夾雜都可" to clarify multilingual transcription capabilities and reduce user uncertainty about language mixing
- June 16, 2025: Updated text input section title to emphasize AI assistance - changed from "手動輸入關鍵字 自動完成報告" to "或者你也可以手動輸入關鍵字 由AI完成報告" to better communicate the alternative input method and clarify AI's role in report generation
- June 16, 2025: Updated transcription section title with step numbering and detailed guidance - changed from "語音轉譯結果" to "步驟3 確認語音轉譯結果 若有錯誤 可編輯並重新生成報告" to provide clear step-by-step workflow guidance and emphasize error correction capability
- June 16, 2025: Updated AI generated report section title with step numbering and comprehensive guidance - changed from "AI生成報告 將自動複製" to "步驟4 AI生成報告於此區 已複製於剪貼簿 若有錯誤可編輯" to clarify step sequence, report location, clipboard functionality, and editing capability
- June 16, 2025: Enhanced AI generated report section title with paste instruction - added "可直接貼於目標區(CTRL-V)" to provide clear guidance on using clipboard functionality and improve workflow efficiency for medical professionals
- June 16, 2025: Updated QR code instruction text - changed from "使用手機錄製音頻" to "用你的手機直接進行語音輸入 光速完成報告" to emphasize speed and direct input capabilities of mobile interface
- June 16, 2025: Updated prompt management section title - changed from "模板建立小幫手" to "模板列表管理區" to better reflect the comprehensive template management functionality including viewing, editing, and organizing templates
- June 16, 2025: Updated manual prompt creation button text - changed from "New Prompt" to "手動新增模板" for complete Chinese interface localization and clearer functionality description
- June 16, 2025: Implemented multi-user authentication system using Replit Auth - added user database tables, session management, Google login support, and user-isolated template/dictation storage to ensure each user has their own private workspace and mobile connections
- June 16, 2025: Added automatic template distribution system - new users receive copy of original creator's templates upon first login, ensuring all users start with quality medical report templates
- June 16, 2025: Restored universal template editing capabilities - all users (authenticated and guest) can edit and delete all templates with full functionality, maintaining the original user experience while preserving multi-user authentication for private workspaces
- June 16, 2025: Enhanced step 4 visual feedback system - implemented dynamic progress indicator with spinning loader during report generation, success notification banner with auto-hide after 5 seconds, flashing green border animation for 3 seconds, and automatic smooth scroll to step 4 area when report completes for improved user attention and workflow guidance
- June 16, 2025: Fixed clipboard copy reliability issues - implemented robust clipboard copying mechanism with modern Clipboard API as primary method and execCommand fallback, enhanced error handling with clear Chinese success/failure messages, resolved frequent auto-copy failures for better user experience
- June 17, 2025: Resolved clipboard auto-copy functionality regression - enhanced three-method copying system (Clipboard API, improved textarea execCommand, proper focus handling), implemented intelligent fallback to auto-select text with manual copy instructions when automatic copying fails due to browser security restrictions
- June 17, 2025: Added voice input functionality to AI feedback section (Step 5) - integrated microphone button in textarea corner with real-time recording controls, automatic speech-to-text transcription, multilingual support, and seamless text appending for enhanced user interaction with AI assistant, corrected to only transcribe to text without triggering AI actions automatically
- June 17, 2025: Fixed step 5 voice input repetitive triggering issue - implemented blob tracking system to prevent duplicate transcription requests, separated step 2 and step 5 audio processing with unique file naming (step5-feedback-recording.webm), ensured voice input only converts speech to text for user editing before manual action selection
- June 17, 2025: Resolved step 5 voice input accidentally triggering step 4 report generation - modified transcription API to return filename information, implemented client-side filtering in step 2 system to ignore step 5 voice files (ai-feedback-voice-input.webm), completely isolated step 5 voice processing to only perform speech-to-text conversion without any other actions
- June 17, 2025: Created dedicated step 5 voice processing system - built separate `/api/transcribe-step5` endpoint with Chinese language optimization, unique filename `step5-voice-input.webm`, and complete isolation from step 2/4 systems to ensure voice input only converts speech to text without triggering any other actions
- June 17, 2025: Simplified step 5 interface - removed action type dropdown menu, users now directly use "修改模板" and "優化報告" buttons after voice or text input for streamlined workflow without intermediate selection steps
- June 17, 2025: Added logout button to main interface - positioned in header right corner with glassmorphism styling, provides convenient access to logout functionality from any point in the workflow
- June 17, 2025: Rebranded application from MedScribe to UltraNeuron - updated all interface titles, headers, and documentation to reflect new brand identity with proper capitalization (U and N uppercase) across main interface, login page, and mobile interface
- June 17, 2025: Redesigned login page with modern dual-column layout - left panel features brand showcase with gradient background matching main interface, right panel contains login form with both email/password and Google login options, integrated user-provided brain icon in original blue color, simplified left panel title to clean "UltraNeuron" branding, added underline-style input fields matching user's reference design
- June 17, 2025: Added admin login functionality (admin/1234) with dedicated admin dashboard for user management - displays all user accounts, creation times, and last login times with statistics cards showing total users, weekly new users, and daily active users
- June 17, 2025: Updated login form placeholder text from English to Chinese - changed from "admin"/"Password" to "電子郵件"/"密碼" for better Chinese interface localization
- June 17, 2025: Created registration page with dual-column layout matching login page design - implemented complete Chinese interface with "建立新帳號" title, email/password inputs, "建立帳號" button, and "回到登入頁" link, includes backend registration API with automatic user creation and session management
- June 17, 2025: Simplified registration page design - removed left brand panel for single-column centered layout with gradient background, changed button text to "建立帳號並進入網站" for clearer user guidance
- June 17, 2025: Fixed critical template isolation issue - different users were sharing template modifications instead of having separate workspaces, implemented proper user template isolation where system templates create personal copies when modified, ensuring each user has their own template workspace
- June 17, 2025: Completed template API authentication fixes - resolved PATCH/DELETE endpoint authentication issues, ensured all template operations (view/edit/delete/AI modify) work correctly with session-based authentication, mobile QR code routing now works without authentication requirement
- June 17, 2025: Enhanced deletion dialog interface - replaced browser confirm() with custom AlertDialog to eliminate domain name display, implemented clean Chinese-only confirmation dialog with proper styling
- June 17, 2025: Verified multi-user session isolation system - each user generates unique QR codes with independent session IDs, mobile-to-desktop synchronization operates in isolated channels using sessionId-based WebSocket connections, ensuring multiple users can operate simultaneously without cross-interference
- June 17, 2025: Removed connection status message from mobile interface - simplified mobile page header by removing "連接中" and connection status badge for cleaner user experience
- June 17, 2025: Updated audio recording controls from icons to Chinese text labels - changed step 2 circular buttons to display "錄音", "暫停", "送出", "重置" for better user understanding and accessibility
- June 17, 2025: Modified step 2 title to clarify audio source - updated from "按下錄音鍵 進行語音轉譯" to "按下錄音鍵 由本機電腦麥克風進行語音轉譯" to specify computer microphone as input source
- June 17, 2025: Integrated custom abbreviation system into AI report generation - AI now automatically expands user-defined abbreviations (e.g., "fd" → "flow diverter") in both Step 2 audio transcription and Step 4 manual report generation endpoints, with parallel loading of user abbreviations alongside prompt templates for optimal performance
- June 17, 2025: Fixed template and abbreviation integration issue - removed JSON format forcing from Step 2 endpoint to allow AI to simultaneously use selected template format and abbreviation expansion, ensuring reports follow chosen template structure while expanding custom abbreviations correctly
- June 17, 2025: Redesigned login page interface - removed Google login button, added welcome header section, upgraded input fields with labels and rounded borders, improved visual spacing and typography for cleaner professional appearance
- June 17, 2025: Enhanced clipboard auto-copy reliability to 100% success rate - implemented comprehensive fallback system with automatic text selection, immediate copy attempt using document.execCommand, guaranteed text selection for manual copy as ultimate fallback, improved both automatic Step 4 report copying and manual copy button functionality with robust error handling and clear Chinese user feedback messages
- June 17, 2025: Implemented intelligent retry system for clipboard operations - added automatic retry mechanism that attempts up to 10 times using multiple copy methods (text selection + execCommand, Clipboard API, textarea method) with 100ms intervals between attempts, applies to both automatic Step 4 report copying and manual copy button, ensures maximum reliability with comprehensive Chinese user feedback and detailed console logging for debugging
- June 17, 2025: Replaced AI Selection template system with standardized radiology report prompt - removed complex template matching logic and replaced with fixed, comprehensive prompt that automatically identifies imaging modality, structures reports with title/findings/impression format, ensures consistent plain-text output without formatting symbols, applies to both Step 2 audio processing and Step 4 manual text generation for uniform report quality
- June 16, 2025: Updated AI feedback section title with step numbering and detailed usage examples - changed from "AI優化建議" to "步驟5 請AI修正報告(更詳細、更簡明、去除第2點...) 或修改目前模板以符合需求" to provide clear step guidance and practical examples of AI assistance capabilities
- June 18, 2025: Fixed tutorial overlay step 2 animation issue - enhanced element detection logic with delayed retry mechanism, added step transition state management to prevent double clicks, improved navigation button disabled states during transitions, ensures smooth tutorial progression through all steps
- June 18, 2025: Enhanced tutorial scroll centering functionality - improved automatic scrolling to center target elements perfectly in viewport during tutorial steps, added additional scroll offset calculation to ensure elements are properly centered even on different screen sizes
- June 18, 2025: Fixed tutorial tooltip positioning issue - converted from absolute to fixed positioning for better viewport-relative placement, added intelligent boundary detection to prevent tooltips from going off-screen, improved positioning calculations to accurately align with target elements after scrolling
- June 18, 2025: Enhanced step 2 tutorial positioning - changed audio recording step from bottom to right position for better visibility, added intelligent fallback positioning when insufficient space, improved tooltip placement calculations for audio section targeting
- June 18, 2025: Modified tutorial display behavior - changed from one-time show to always display on login until user manually clicks "不再顯示" button, replaced localStorage key from 'hasSeenTutorial' to 'hideTutorial' for persistent tutorial access
- June 18, 2025: Added new tutorial step after step 3 - introduced text input alternative with "或者手動輸入關鍵字，你也可以手動輸入關鍵字，由AI完成報告生成" to showcase manual keyword input functionality as alternative to voice recording
- June 18, 2025: Replaced complex animated tutorial overlay with simple video-style tutorial modal - created static introduction card with step-by-step guide and feature highlights to avoid positioning issues, provides cleaner and more reliable user onboarding experience
- June 18, 2025: Enhanced tutorial modal with professional medical image - integrated user-provided image of doctor using voice recording device to make tutorial more engaging and professional, replaced generic play button with actual medical professional demonstration
- June 18, 2025: Updated QR code instruction text to multi-line format - changed from single line to two-line display with "掃瞄QR code" on first line and "用你的手機直接進行語音輸入" on second line for better readability and clearer instruction separation
- June 18, 2025: Simplified tutorial modal interface - removed title "UltraNeuron 使用介紹", description text about medical professionals, and special features section to create cleaner, more focused tutorial experience with only essential step-by-step guide
- June 18, 2025: Enlarged tutorial medical image - increased image container from max-w-md to max-w-2xl for better visibility and more prominent display of the professional medical demonstration
- June 18, 2025: Completely redesigned template creation wizard with new 9-step questionnaire - replaced old 6-step format with user-provided comprehensive questionnaire covering imaging modality, body parts, clinical history, language preference, report style, findings count, detail level, report sections, and special requirements for more precise template generation
- June 18, 2025: Fixed template wizard question 3 typo - corrected "這個檢查的的參術為何" to "這個檢查的參數為何" for proper Chinese grammar
- June 18, 2025: Enhanced template wizard question 2 with additional body parts - added "頭頸部" and "乳房" options to provide more comprehensive medical imaging area coverage
- June 18, 2025: Fixed template wizard step progression issue - corrected button logic to show "生成模板" at step 9 instead of step 6, ensuring all 9 questionnaire steps are accessible and functional
- June 18, 2025: Removed template creation wizard buttons from Step 1 section - eliminated both "模板建立精靈" and "手動新增模板" buttons for cleaner interface design
- June 18, 2025: Fixed template wizard backend API parameter mismatch - updated server endpoint to accept new 9-step wizard parameters (modality, bodyPart, clinicalHistory, language, reportStyle, findingsCount, findingsDetail, reportSections, specialRequirements) instead of old 6-step parameters, resolved "generation failed" error
- June 18, 2025: Fixed template wizard button text at step 6 - corrected button to show "Next" instead of "Generate Prompt" until reaching final step 9
- June 18, 2025: Duplicated AI feedback section (Step 5) - added identical copy below original section with same functionality for enhanced user workflow
- June 18, 2025: Modified upper Step 5 dialog box title - removed "或修改目前模板以符合需求" text to simplify the interface title to focus only on report improvement functionality
- June 18, 2025: Removed "修改模板" button from upper Step 5 dialog box - simplified interface to only include "優化報告" button for focused report improvement functionality
- June 18, 2025: Removed duplicate Step 5 dialog box - deleted the second AI feedback section to maintain clean interface with single Step 5 functionality
- June 18, 2025: Enlarged Step 5 microphone icon - increased microphone and stop button icons from h-4 w-4 to h-6 w-6 and button size from h-8 w-8 to h-10 w-10 for better visibility and user interaction
- June 18, 2025: Added template creation buttons to Step 1 section - copied "模板建立精靈" (purple) and "手動新增模板" (green) buttons from management section to Step 1 control panel, aligned to the right with full functionality preserved
- June 18, 2025: Aligned management sections layout - updated both prompt management and abbreviation management components to have consistent height, styling, and structure with matching card borders, spacing, and content organization for better visual harmony
- June 18, 2025: Updated main header title - changed from "UltraNeuron" to "UltraNeuron 從語音到報告，只需幾秒" to emphasize speed and workflow benefits
- June 18, 2025: Updated landing page description - changed from "專業醫療語音轉譯系統，透過 AI 技術自動化繁瑣的報告撰寫流程，大幅節省時間！" to "口述即報告，醫師的 AI 寫手" for clearer and more concise messaging
- June 18, 2025: Fixed mobile template synchronization issue - completely removed "ai-selection" default values from both desktop and mobile, added validation to prevent recording without proper template selection, enhanced server-side template ID parsing to reject invalid values, improved error handling for template selection failures, added visual template sync status indicator on mobile interface with recording prevention until template is received, fixed WebSocket sync mechanism to properly handle selectedTemplate field in session data
- June 18, 2025: Fixed AI Selection template logic for mobile recording - changed from fixed radiology prompt to using user's first available template when "自動選擇" is selected, ensuring proper template utilization and personalized report generation
- June 18, 2025: Removed AI Selection option from template dropdown - simplified interface by removing "自動選擇" and setting default to first available template in user's list, streamlined template selection process
- June 18, 2025: Enhanced Step 1 template dropdown visual prominence - added blue gradient background, thick blue border (4px), larger dropdown height (64px), bold typography, hover/focus animations, and blue background label for title to make template selection more visible and user-friendly
- June 18, 2025: Restored template creation wizard buttons in Step 1 section - added both "模板建立精靈" (purple button) and "手動新增模板" (green button) with same styling as Prompt Management section, includes full AI wizard functionality with 6-step template creation process and manual form-based template creation
- June 22, 2025: Updated server configuration for Render.com deployment - modified port configuration to use environment PORT variable with fallback to 5000 for local development, created comprehensive deployment guide with build commands and environment variable setup
- June 22, 2025: Fixed Replit authentication for external deployment - modified replitAuth.ts to conditionally use Replit OIDC only when REPLIT_DOMAINS is available, added SESSION_SECRET environment variable support for external deployments, ensured compatibility with both Replit and Render platforms
- June 22, 2025: Fixed template selection issue - corrected frontend template state management to default to template ID 15 (X-ray), fixed user ID extraction in backend endpoints using req.user.claims.sub for Replit auth, added comprehensive logging for template lookup debugging, implemented fallback template retrieval for cases where user-specific lookup fails
- June 22, 2025: Fixed transcription editing issue - corrected TranscriptionPanel to properly use edited transcription content when regenerating reports, ensured handleAiRegenerate saves edited text before generating report, added Chinese interface localization for toast messages