# What You Will See - Visual Guide

## When You Open the Workflow Tab

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ PromptForge                                                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│ [Text] [Image] [Video] [Audio] [Workflow] ← Click here!                     │
├──────────┬──────────────────────────────────────────────┬──────────────────┤
│          │                                              │                  │
│  Node    │           Empty Canvas                       │   Properties     │
│ Library  │                                              │   Panel          │
│          │                                              │                  │
│ 🔍Search │                                              │   (Select a      │
│          │                                              │    node to       │
│ Category │                                              │    see props)    │
│ ▼ Sample │                                              │                  │
│   Node1  │                                              │                  │
│   Node2  │                                              │                  │
│          │                                              │                  │
│ Category │                                              │                  │
│ ▶ Loader │                                              │                  │
│          │                                              │                  │
│          │                                              │                  │
│          │                                              │                  │
│          │                                              │                  │
│          │                                              │                  │
├──────────┴──────────────────────────────────────────────┴──────────────────┤
│ Nodes: 0 │ Connections: 0 │ Queue: 0                                       │
└─────────────────────────────────────────────────────────────────────────────┘
```

## After Adding Your First Node

Press `Space` or click "Nodes" button, then click "CheckpointLoaderSimple":

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [📚 Nodes] [💾 Save] [📂 Load] [🗑️ Clear] │ [▶️ Execute] │ [⚙️] [📋] [🔍 100%] │
├──────────┬──────────────────────────────────────────────┬──────────────────┤
│          │                                              │                  │
│  Node    │  ┌─────────────────────────┐                │   Properties     │
│ Library  │  │ CheckpointLoaderSimple  │                │                  │
│          │  ├─────────────────────────┤                │   Checkpoint     │
│ 🔍Search │  │ ckpt_name               │                │   Loader Simple  │
│          │  │                         │                │   ─────────────  │
│ Category │  │              MODEL ●────┤                │   ckpt_name *    │
│ ▼ Sample │  │              CLIP  ●────┤                │   [Select...]    │
│   KSamp  │  │              VAE   ●────┤                │                  │
│          │  └─────────────────────────┘                │   OUTPUTS        │
│ Category │                                              │   ● MODEL        │
│ ▼ Loader │                                              │   ● CLIP         │
│   Check  │                                              │   ● VAE          │
│   LoRA   │                                              │                  │
│          │                                              │                  │
│          │  [Minimap]                                   │                  │
│          │  ┌────────┐                                  │                  │
│          │  │ ▪      │                                  │                  │
├──────────┴──┴────────┴──────────────────────────────────┴──────────────────┤
│ Nodes: 1 │ Connections: 0 │ Queue: 0                                       │
└─────────────────────────────────────────────────────────────────────────────┘
```

## After Building a Complete Workflow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [📚 Nodes] [💾 Save] [📂 Load] [🗑️ Clear] │ [▶️ Execute] │ [⚙️] [📋] [🔍 100%] │
├──────────┬──────────────────────────────────────────────┬──────────────────┤
│          │                                              │                  │
│  Node    │  ┌──────────────┐                            │   Properties     │
│ Library  │  │ Checkpoint   │                            │                  │
│          │  │ Loader       │                            │   KSampler       │
│ 🔍[text] │  │   MODEL ●────┼────┐                       │   sampling       │
│          │  │   CLIP  ●────┼─┐  │                       │   ─────────────  │
│ Category │  │   VAE   ●────┼┐│  │                       │   seed *         │
│ ▼ Sample │  └──────────────┘││  │                       │   [12345]        │
│   KSamp  │                  ││  │                       │                  │
│          │  ┌──────────────┐││  │  ┌──────────────┐    │   steps *        │
│ Category │  │ CLIP Text    │││  │  │ Empty Latent │    │   [20]           │
│ ▼ Condit │  │ Encode (+)   │││  │  │ Image        │    │                  │
│   CLIP   │  │ ● CLIP       │││  │  │   LATENT ●───┼─┐  │   cfg *          │
│   Cond   │  │   COND ●─────┼┼┼──┼─┐└──────────────┘ │  │   [7.0]          │
│          │  └──────────────┘││  │ │                 │  │                  │
│ Category │                  ││  │ │  ┌──────────────┴┐ │   sampler *      │
│ ▶ Latent │  ┌──────────────┐││  │ │  │ KSampler      │ │   [euler    ▼]   │
│          │  │ CLIP Text    │││  │ │  │ ● MODEL       │ │                  │
│          │  │ Encode (-)   │││  │ │  │ ● positive    │ │   OUTPUTS        │
│          │  │ ● CLIP       │││  │ │  │ ● negative    │ │   ● LATENT       │
│          │  │   COND ●─────┼┼┼──┼─┼──┤ ● latent      │ │                  │
│          │  └──────────────┘││  │ │  │   LATENT ●────┼─┤                  │
│          │                  ││  │ │  └───────────────┘ │                  │
│          │                  ││  │ └────────────────────┘                  │
│          │                  ││  └──────────────────────────────────────┐  │
│          │                  │└─────────────────────────────────────────┼──┤
│          │                  │                                          │  │
│          │                  │  ┌──────────────┐                        │  │
│          │                  │  │ VAE Decode   │                        │  │
│          │                  │  │ ● VAE        │                        │  │
│          │                  │  │ ● samples    │                        │  │
│          │                  └──┤   IMAGE ●────┼──┐                     │  │
│          │                     └──────────────┘  │                     │  │
│          │                                       │                     │  │
│          │                     ┌──────────────┐  │                     │  │
│          │                     │ Save Image   │  │                     │  │
│          │                     │ ● images     │  │                     │  │
│          │                     └──────────────┘  │                     │  │
│          │                                       └─────────────────────┘  │
│          │  [Minimap]                                                     │
│          │  ┌────────┐                                                    │
│          │  │ ▪ ▪ ▪  │                                                    │
│          │  │ ▪ ▪    │                                                    │
├──────────┴──┴────────┴────────────────────────────────────────────────────┤
│ Nodes: 6 │ Connections: 8 │ Queue: 0                                       │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Connection Colors You'll See

When you create connections, they'll be colored by type:

```
Purple Lines   ─────  MODEL connections
Yellow Lines   ─────  CLIP connections
Red Lines      ─────  VAE connections
Cyan Lines     ─────  LATENT connections
Blue Lines     ─────  IMAGE connections
Green Lines    ─────  CONDITIONING connections
```

## When You Execute a Workflow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [📚 Nodes] [💾 Save] [📂 Load] [🗑️ Clear] │ [▶️ Execute] │ [⚙️] [📋] [🔍 100%] │
├──────────┬──────────────────────────────────────────────┬──────────────────┤
│          │                                              │                  │
│  Node    │  [Your workflow with nodes]                  │   Queue          │
│ Library  │                                              │                  │
│          │  Nodes will pulse green when executing       │   ▶️ Workflow #1 │
│          │                                              │   [RUNNING]      │
│          │                                              │   Nodes: 6       │
│          │                                              │   Connections: 8 │
│          │                                              │   Time: 12:34:56 │
│          │                                              │                  │
│          │                                              │   ✅ Workflow #2 │
│          │                                              │   [COMPLETED]    │
│          │                                              │   Nodes: 3       │
│          │                                              │   Time: 12:34:50 │
│          │                                              │                  │
├──────────┴──────────────────────────────────────────────┴──────────────────┤
│ Nodes: 6 │ Connections: 8 │ Queue: 2                                       │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Node States You'll See

### Normal Node
```
┌─────────────────────────┐
│ Node Name          [×]  │  ← Gray border
├─────────────────────────┤
│ ● Input                 │
│               Output ●  │
└─────────────────────────┘
```

### Selected Node
```
┌═════════════════════════┐
║ Node Name          [×]  ║  ← Blue border (thicker)
╠═════════════════════════╣
║ ● Input                 ║
║               Output ●  ║
╚═════════════════════════╝
```

### Executing Node
```
┌─────────────────────────┐
│ Node Name          [×]  │  ← Green border, pulsing
├─────────────────────────┤
│ ● Input                 │
│               Output ●  │
└─────────────────────────┘
  (animated pulse effect)
```

### Hover Over Node
```
┌─────────────────────────┐
│ Node Name          [×]  │  ← Accent blue border
├─────────────────────────┤  ← Delete button turns red
│ ● Input                 │  ← Sockets grow larger
│               Output ●  │
└─────────────────────────┘
```

## Socket States

### Unconnected Socket
```
● ← Small circle, hollow
```

### Connected Socket
```
● ← Small circle, filled with type color
```

### Hover Over Socket
```
● ← Larger circle, glowing
```

## What Happens When You...

### Press Space
```
Node Palette slides in from left
You can search and browse all nodes
Click any node to add it to canvas
```

### Click a Node
```
Node gets blue border (selected)
Properties panel shows on right
You can edit all node properties
```

### Drag from Output Socket
```
Dashed line follows your mouse
Line color matches socket type
Release on input socket to connect
```

### Click Execute
```
Workflow validates
Queue panel shows status
Nodes pulse green during execution
Results appear in queue when done
```

### Save Workflow
```
Dialog asks for filename
Workflow saves as JSON
Can load it later with Load button
```

## Color Scheme

### Background
```
Canvas:     Very Dark Gray  #1e1e1e
Panels:     Dark Gray       #2a2a2a
Nodes:      Medium Gray     #353535
Hover:      Light Gray      #404040
```

### Text
```
Primary:    Light Gray      #e0e0e0
Secondary:  Medium Gray     #b0b0b0
Disabled:   Dark Gray       #707070
```

### Accents
```
Primary:    Blue            #4a90e2
Success:    Green           #66bb6a
Warning:    Orange          #ffa726
Error:      Red             #ef5350
```

## Tips for Best Experience

### 1. Use Keyboard Shortcuts
- `Space` - Quick access to nodes
- `Ctrl+S` - Save your work often
- `Delete` - Quick node removal
- `Shift+Drag` - Navigate large workflows

### 2. Organize Your Workflow
- Keep related nodes close together
- Use the grid for alignment
- Connect nodes left-to-right
- Group similar operations

### 3. Check Types
- Match socket colors when connecting
- Purple to purple, blue to blue, etc.
- Invalid connections won't work
- Look for type in socket tooltip

### 4. Use Properties Panel
- Click node to see all properties
- Required fields marked with *
- Set values before executing
- Check outputs list

### 5. Monitor Queue
- Watch execution progress
- Check for errors
- Review completed workflows
- Track execution times

## What to Expect

### Performance
- Smooth 60fps canvas
- Instant node addition
- Fast connection creation
- Quick property updates

### Responsiveness
- Immediate visual feedback
- Hover effects on everything
- Smooth animations
- No lag or delay

### Reliability
- Type-safe connections
- Validation before execution
- Clear error messages
- Graceful error handling

## Your First 5 Minutes

### Minute 1: Open Editor
- Click Workflow tab
- See empty canvas
- Notice node palette on left

### Minute 2: Add Nodes
- Press Space
- Search "checkpoint"
- Click to add
- See node appear

### Minute 3: Connect Nodes
- Add more nodes
- Drag from output to input
- See colored connections
- Watch validation

### Minute 4: Edit Properties
- Click a node
- See properties panel
- Edit some values
- See changes apply

### Minute 5: Execute
- Click Execute button
- Watch queue panel
- See nodes pulse
- Get results!

---

**You're ready to start!** 🚀

Launch your app, click the Workflow tab, and start creating amazing AI workflows with your new professional node editor!
