# LexiSearch – Dictionary App Design Document

## 1. Architecture

```
┌─────────────────────────────────────────────────────┐
│                   React Native (Expo)                │
│                                                      │
│  ┌──────────────────────────────────────────────┐   │
│  │            NavigationContainer               │   │
│  │  ┌───────────────────────────────────────┐  │   │
│  │  │       DrawerNavigator                 │  │   │
│  │  │  ┌─────────────────────────────────┐  │  │   │
│  │  │  │       StackNavigator            │  │  │   │
│  │  │  │  SearchScreen → WordDetailScreen│  │  │   │
│  │  │  └─────────────────────────────────┘  │  │   │
│  │  │  DrawerContent (History Sidebar)       │  │   │
│  │  └───────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────┘   │
│                                                      │
│  Context Layer: SearchHistoryContext (useState)      │
│  Service Layer: api.js (axios)                       │
└─────────────────────────────────────────────────────┘
             │  HTTP GET (axios)
             ▼
┌──────────────────────────────────┐
│  Free Dictionary API             │
│  api.dictionaryapi.dev           │
└──────────────────────────────────┘
```

## 2. Data Flow Diagram (Level 0 – Context)

```
         ┌─────────┐   search word    ┌────────────────┐
         │  User   │ ───────────────► │  LexiSearch    │
         │         │ ◄─────────────── │  Mobile App    │
         └─────────┘  definitions,    └───────┬────────┘
                       phonetics,             │ GET /entries/en/{word}
                       examples               ▼
                                    ┌────────────────────┐
                                    │ Free Dictionary API │
                                    └────────────────────┘
```

## 3. Data Flow Diagram (Level 1 – Internal)

```
 User Input
     │
     ▼
[1.0 Validate Input]────► Empty? ──► Show validation error
     │
     ▼
[2.0 Fetch Word Data] (axios GET)
     │
     ├── 404 ──────────────────────► [5.0 Show "Word Not Found"]
     ├── Network Error ─────────────► [5.0 Show Network Error]
     │
     ▼
[3.0 Parse JSON Response]
     │
     ├── word, phonetics, meanings, definitions, examples
     │
     ▼
[4.0 Add to Search History] (SearchHistoryContext)
     │
     ▼
[5.0 Render WordDetailScreen]
     │
     ├── Header: word + phonetic + audio button
     ├── Meanings loop → part of speech + definitions
     └── Example sentences + synonyms
```

## 4. API Endpoint

| Method | URL                                              | Purpose              |
|--------|--------------------------------------------------|----------------------|
| GET    | `https://api.dictionaryapi.dev/api/v2/entries/en/{word}` | Fetch word definition |

### Response Structure (simplified)
```json
[
  {
    "word": "hello",
    "phonetic": "/həˈloʊ/",
    "phonetics": [
      { "text": "/həˈloʊ/", "audio": "https://...mp3" }
    ],
    "meanings": [
      {
        "partOfSpeech": "exclamation",
        "definitions": [
          {
            "definition": "Used as a greeting.",
            "example": "Hello, how are you?",
            "synonyms": ["hi", "hey"]
          }
        ]
      }
    ]
  }
]
```

### Error Response (404)
```json
{
  "title": "No Definitions Found",
  "message": "...",
  "resolution": "..."
}
```

## 5. Screens / Pages

| Screen           | File                              | Purpose                                          |
|------------------|-----------------------------------|--------------------------------------------------|
| Search Screen    | `src/screens/SearchScreen.js`     | Text input, search button, validation, loading   |
| Word Detail      | `src/screens/WordDetailScreen.js` | Definitions, phonetics, audio, examples          |
| Drawer / History | `src/components/DrawerContent.js` | Search history list, navigate back to any word   |

## 6. Component Tree

```
App.js
└── SearchHistoryProvider (Context)
    └── NavigationContainer
        └── DrawerNavigator
            ├── DrawerContent (sidebar)
            │   └── history items → trigger re-fetch
            └── MainStack (StackNavigator)
                ├── SearchScreen
                │   ├── TextInput
                │   ├── Search Button / ActivityIndicator
                │   └── Error Box (conditional)
                └── WordDetailScreen
                    ├── Word Header (word + phonetic + audio btn)
                    ├── Multiple Pronunciation list (conditional)
                    └── MeaningCard[] (partOfSpeech + definitions[])
                        └── Definition + Example + Synonyms
```

## 7. State Management

| State              | Location                  | Type        |
|--------------------|---------------------------|-------------|
| `history`          | SearchHistoryContext       | string[]    |
| `word` (input)     | SearchScreen (local)      | string      |
| `loading`          | SearchScreen (local)      | boolean     |
| `error`            | SearchScreen (local)      | string      |
| `wordData`         | WordDetailScreen (local)  | object[]    |
| `playingUrl`       | WordDetailScreen (local)  | string|null |
| `audioLoading`     | WordDetailScreen (local)  | boolean     |

## 8. Libraries Used

| Library                      | Purpose                       |
|------------------------------|-------------------------------|
| `expo`                       | Development platform          |
| `axios`                      | HTTP requests to Dictionary API |
| `expo-av`                    | Audio playback (pronunciations) |
| `@react-navigation/native`   | Navigation container          |
| `@react-navigation/drawer`   | Slide-out drawer (history)    |
| `@react-navigation/stack`    | Stack navigation between screens |
| `react-native-gesture-handler` | Required by drawer navigation |
| `react-native-reanimated`    | Required by drawer navigation |
| `react-native-screens`       | Native screen performance     |
| `react-native-safe-area-context` | Safe area insets           |
