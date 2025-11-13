# Help and Documentation System

This document describes the comprehensive help and documentation system for PromptForge.

## Overview

The help system provides:
- Contextual help for all features
- Interactive guided tours
- Searchable documentation
- Video tutorials
- FAQ section
- Community support integration
- Contextual tooltips

## Components

### 1. Help Service (`src/renderer/services/helpService.js`)

Central service managing all help content, tours, and tooltips.

#### Features

- **Help Content Management**: Organized help content for each section
- **Search Functionality**: Full-text search across all help content
- **Guided Tours**: Step-by-step interactive tours
- **Tooltips**: Contextual help for UI elements
- **Video Tutorials**: Curated video content
- **FAQ**: Frequently asked questions
- **Community Links**: Integration with support channels

#### Usage

```javascript
import helpService from '../services/helpService';

// Get help content for a section
const content = helpService.getHelpContent('simple-mode');

// Search help
const results = helpService.searchHelp('workflow');

// Get tooltip
const tooltip = helpService.getTooltip('prompt-input');

// Start a guided tour
const tour = helpService.startTour('simple-mode-tour');

// Get video tutorials
const tutorials = helpService.getVideoTutorials();

// Get FAQ
const faq = helpService.getFAQ();

// Get community links
const links = helpService.getCommunityLinks();
```

### 2. Help Panel (`src/renderer/components/HelpPanel.jsx`)

Slide-out panel displaying help content, tutorials, FAQ, and community links.

#### Features

- **Tabbed Interface**: Overview, Tutorials, FAQ, Community
- **Search**: Real-time search across all content
- **Responsive Design**: Adapts to different screen sizes
- **External Links**: Opens community resources in browser

#### Usage

```jsx
import HelpPanel from '../components/HelpPanel';

function MyComponent() {
  const [showHelp, setShowHelp] = useState(false);
  
  return (
    <>
      <button onClick={() => setShowHelp(true)}>
        Help
      </button>
      
      {showHelp && (
        <HelpPanel
          section="simple-mode"
          onClose={() => setShowHelp(false)}
        />
      )}
    </>
  );
}
```

### 3. Guided Tour (`src/renderer/components/GuidedTour.jsx`)

Interactive step-by-step tours highlighting UI elements.

#### Features

- **Element Highlighting**: Spotlights target elements
- **Progress Tracking**: Shows current step and progress
- **Navigation**: Next, Previous, Skip controls
- **Responsive Positioning**: Adapts to element positions
- **Dark Overlay**: Focuses attention on highlighted element

#### Usage

```jsx
import GuidedTour from '../components/GuidedTour';

function MyComponent() {
  const [activeTour, setActiveTour] = useState(null);
  
  return (
    <>
      <button onClick={() => setActiveTour('simple-mode-tour')}>
        Start Tour
      </button>
      
      {activeTour && (
        <GuidedTour
          tourId={activeTour}
          onComplete={() => setActiveTour(null)}
          onSkip={() => setActiveTour(null)}
        />
      )}
    </>
  );
}
```

### 4. Tooltip (`src/renderer/components/Tooltip.jsx`)

Contextual tooltips for UI elements.

#### Features

- **Automatic Positioning**: Smart placement (top, bottom, left, right)
- **Viewport Awareness**: Stays within screen bounds
- **Delay Control**: Configurable show delay
- **Help Service Integration**: Automatic content from help service

#### Usage

```jsx
import Tooltip from '../components/Tooltip';

function MyComponent() {
  return (
    <Tooltip elementId="prompt-input" placement="bottom">
      <input type="text" placeholder="Enter prompt..." />
    </Tooltip>
    
    // Or with custom content
    <Tooltip content="Custom tooltip text" placement="top">
      <button>Hover me</button>
    </Tooltip>
  );
}
```

## Help Content Structure

### Section Content

Each section has structured help content:

```javascript
{
  title: 'Section Title',
  description: 'Brief description',
  sections: [
    {
      title: 'Subsection Title',
      content: 'Detailed content'
    }
  ],
  shortcuts: [
    { key: 'Ctrl+C', action: 'Copy' }
  ],
  examples: [
    'Example 1',
    'Example 2'
  ]
}
```

### Available Sections

- `simple-mode`: Simple mode interface
- `workflow-editor`: Workflow editor
- `model-management`: Model management
- `text-generation`: Text generation
- `image-generation`: Image generation
- `video-generation`: Video generation
- `audio-generation`: Audio generation

## Guided Tours

### Available Tours

1. **Simple Mode Tour** (`simple-mode-tour`)
   - Prompt input
   - Style selection
   - Advanced options
   - Generate button
   - Results gallery

2. **Workflow Editor Tour** (`workflow-editor-tour`)
   - Node library
   - Canvas
   - Properties panel
   - Queue controls
   - Minimap

3. **Model Management Tour** (`model-management-tour`)
   - Installed models
   - Hardware monitoring
   - Model browser
   - Search and filter

### Tour Step Structure

```javascript
{
  target: '#element-id',        // CSS selector
  title: 'Step Title',
  content: 'Step description',
  placement: 'bottom'            // top, bottom, left, right, center
}
```

### Creating New Tours

```javascript
// In helpService.js
this.tourSteps.set('my-tour', [
  {
    target: '#step1',
    title: 'First Step',
    content: 'Description of first step',
    placement: 'bottom'
  },
  {
    target: '#step2',
    title: 'Second Step',
    content: 'Description of second step',
    placement: 'right'
  }
]);
```

## Tooltips

### Predefined Tooltips

Tooltips are defined in `helpService.js`:

```javascript
const tooltips = {
  'prompt-input': 'Enter your prompt here...',
  'cfg-scale': 'Controls how closely...',
  // ... more tooltips
};
```

### Adding New Tooltips

1. Add to `getTooltip()` method in `helpService.js`
2. Use the element ID in your component:

```jsx
<Tooltip elementId="my-element">
  <div id="my-element">Content</div>
</Tooltip>
```

## Video Tutorials

### Tutorial Structure

```javascript
{
  id: 'tutorial-id',
  title: 'Tutorial Title',
  description: 'Brief description',
  duration: '5:23',
  url: 'https://youtube.com/watch?v=...',
  thumbnail: '/path/to/thumbnail.jpg'
}
```

### Adding New Tutorials

Add to `getVideoTutorials()` in `helpService.js`:

```javascript
{
  id: 'new-tutorial',
  title: 'New Tutorial',
  description: 'Learn something new',
  duration: '10:00',
  url: 'https://youtube.com/watch?v=example',
  thumbnail: '/tutorials/new-tutorial.jpg'
}
```

## FAQ

### FAQ Structure

```javascript
{
  question: 'Question text?',
  answer: 'Detailed answer text.'
}
```

### Adding New FAQ Items

Add to `getFAQ()` in `helpService.js`:

```javascript
{
  question: 'How do I...?',
  answer: 'You can do this by...'
}
```

## Community Integration

### Supported Platforms

- **Discord**: Community chat
- **GitHub**: Issues and contributions
- **Forum**: Discussion board
- **Documentation**: Full documentation site
- **Tutorials**: Tutorial website
- **YouTube**: Video content

### Configuring Links

Update `getCommunityLinks()` in `helpService.js`:

```javascript
{
  discord: 'https://discord.gg/your-server',
  github: 'https://github.com/your-org/your-repo',
  forum: 'https://forum.your-domain.com',
  documentation: 'https://docs.your-domain.com',
  tutorials: 'https://tutorials.your-domain.com',
  youtube: 'https://youtube.com/@your-channel'
}
```

## Search Functionality

### Search Algorithm

The search function looks for matches in:
1. Section titles
2. Section descriptions
3. Subsection titles
4. Subsection content

### Search Results

Results include:
- Section identifier
- Match type (title, description, section)
- Matched content
- Context

### Usage

```javascript
const results = helpService.searchHelp('workflow');

results.forEach(result => {
  console.log(result.section);      // Section ID
  console.log(result.type);         // Match type
  console.log(result.content);      // Matched content
});
```

## Best Practices

### Writing Help Content

1. **Be Concise**: Keep descriptions brief and clear
2. **Use Examples**: Provide concrete examples
3. **Include Screenshots**: Visual aids help understanding
4. **Update Regularly**: Keep content current with features
5. **Test Thoroughly**: Verify all links and tours work

### Creating Tours

1. **Start Simple**: Begin with basic features
2. **Logical Flow**: Follow natural user workflow
3. **Clear Targets**: Use specific, stable selectors
4. **Brief Steps**: Keep each step focused
5. **Test Positioning**: Verify on different screen sizes

### Writing Tooltips

1. **Be Brief**: One or two sentences maximum
2. **Be Specific**: Explain the exact purpose
3. **Avoid Jargon**: Use simple language
4. **Include Defaults**: Mention recommended values
5. **Update Regularly**: Keep in sync with features

## Accessibility

### Keyboard Navigation

- **Tab**: Navigate through help panel
- **Enter**: Activate buttons and links
- **Escape**: Close help panel or tour
- **Arrow Keys**: Navigate FAQ items

### Screen Reader Support

- Semantic HTML structure
- ARIA labels for interactive elements
- Alt text for images
- Descriptive link text

## Localization

### Adding Translations

1. Create language-specific content files
2. Update `helpService.js` to load based on locale
3. Provide translated video tutorials
4. Translate FAQ and tooltips

### Example Structure

```javascript
// en.js
export const helpContent = {
  'simple-mode': {
    title: 'Simple Mode',
    description: 'Generate images...'
  }
};

// es.js
export const helpContent = {
  'simple-mode': {
    title: 'Modo Simple',
    description: 'Generar imágenes...'
  }
};
```

## Analytics

### Tracking Help Usage

Track which help features are used:

```javascript
// Track help panel opens
analytics.track('help_panel_opened', { section: 'simple-mode' });

// Track tour starts
analytics.track('tour_started', { tourId: 'simple-mode-tour' });

// Track tour completions
analytics.track('tour_completed', { tourId: 'simple-mode-tour' });

// Track search queries
analytics.track('help_searched', { query: 'workflow' });
```

### Improving Content

Use analytics to:
- Identify frequently searched topics
- Find incomplete tours
- Discover confusing features
- Prioritize documentation updates

## Future Enhancements

- [ ] AI-powered help chatbot
- [ ] Interactive code examples
- [ ] In-app video player
- [ ] Offline documentation
- [ ] User-contributed tutorials
- [ ] Context-aware suggestions
- [ ] Multi-language support
- [ ] Voice-guided tours
