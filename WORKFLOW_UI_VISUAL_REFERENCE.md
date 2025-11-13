# Workflow UI Visual Reference

## Layout Structure

```
┌─────────────────────────────────────────────────────────────────────┐
│ Toolbar                                                              │
│ [📚 Nodes] [💾 Save] [📂 Load] [🗑️ Clear] │ [▶️ Execute] │ [⚙️] [📋] [🔍 100%] │
├──────────┬──────────────────────────────────────────────┬───────────┤
│          │                                              │           │
│  Node    │           Canvas Area                        │Properties │
│ Palette  │                                              │  Panel    │
│          │  ┌──────────────┐                            │           │
│ 🔍Search │  │ Node Header  │                            │ Node Info │
│          │  ├──────────────┤                            │           │
│ Category │  │ ● Input 1    │                            │ Property1 │
│ ▼ Sample │  │ ● Input 2    │                            │ [value]   │
│   Node1  │  │              │                            │           │
│   Node2  │  │   Output 1 ● │                            │ Property2 │
│          │  │   Output 2 ● │                            │ [value]   │
│ Category │  └──────────────┘                            │           │
│ ▶ Loader │                                              │ Outputs   │
│          │                                              │ ● TYPE1   │
│          │  [Minimap]                                   │ ● TYPE2   │
│          │  ┌────────┐                                  │           │
│          │  │ ▪ ▪ ▪  │                                  │           │
│          │  │ ▪ ▪    │                                  │           │
│          │  └────────┘                                  │           │
├──────────┴──────────────────────────────────────────────┴───────────┤
│ Status Bar                                                           │
│ Nodes: 5 │ Connections: 4 │ Queue: 2                                │
└─────────────────────────────────────────────────────────────────────┘
```

## Node Structure

```
┌─────────────────────────┐
│ Node Name          [×]  │ ← Header (draggable)
├─────────────────────────┤
│ ● Input 1               │ ← Input sockets (left)
│ ● Input 2 *             │   (* = required)
│                         │
│ ─────────────────────── │ ← Divider
│                         │
│               Output 1 ●│ ← Output sockets (right)
│               Output 2 ●│
└─────────────────────────┘
         [category]        ← Category badge
```

## Connection Types

```
Output Socket → Input Socket

Valid Connection:
  MODEL ●─────────● MODEL     ✅ Same type
  IMAGE ●─────────● *         ✅ Wildcard accepts all
  * ●─────────────● STRING    ✅ Wildcard outputs all

Invalid Connection:
  MODEL ●─────────● IMAGE     ❌ Type mismatch
  NODE1 ●─────────● NODE1     ❌ Same node
```

## Type Color Reference

```
● MODEL         #b366ff  Purple
● CLIP          #ffd500  Yellow
● VAE           #ff6e6e  Red
● LATENT        #00d4ff  Cyan
● IMAGE         #64b5f6  Light Blue
● CONDITIONING  #a5d6a7  Light Green
● MASK          #81c784  Green
● CONTROL_NET   #ffb74d  Orange
● STRING        #9e9e9e  Gray
● INT           #29b6f6  Blue
● FLOAT         #66bb6a  Green
● BOOLEAN       #ef5350  Red
```

## Node States

### Normal
```
┌─────────────────────────┐
│ Node Name          [×]  │
├─────────────────────────┤
│ ● Input                 │
│               Output ●  │
└─────────────────────────┘
```

### Selected
```
┌═════════════════════════┐ ← Blue border
║ Node Name          [×]  ║
╠═════════════════════════╣
║ ● Input                 ║
║               Output ●  ║
╚═════════════════════════╝
```

### Executing
```
┌─────────────────────────┐ ← Green border, pulsing
│ Node Name          [×]  │
├─────────────────────────┤
│ ● Input                 │
│               Output ●  │
└─────────────────────────┘
  (animated pulse effect)
```

### Hover
```
┌─────────────────────────┐ ← Accent border
│ Node Name          [×]  │ ← Delete button visible
├─────────────────────────┤
│ ● Input                 │ ← Sockets scale up
│               Output ●  │
└─────────────────────────┘
```

## Connection Rendering

### Bezier Curve
```
Output                    Input
   ●                         ●
    \                       /
     \                     /
      \                   /
       ─────────────────
```

### Temporary Connection (while dragging)
```
Output                    Mouse
   ●                         ×
    \                       /
     \                     /
      \                   /
       ─ ─ ─ ─ ─ ─ ─ ─ ─  (dashed line)
```

### Multiple Connections
```
        ┌─────────┐
        │ Node A  │
        │      ●──┼──────┐
        └─────────┘      │
                         │
        ┌─────────┐      │    ┌─────────┐
        │ Node B  │      ├────┤ Node D  │
        │      ●──┼──────┘    │         │
        └─────────┘           └─────────┘
                         
        ┌─────────┐           
        │ Node C  │           
        │      ●──┼───────────┐
        └─────────┘           │
                              │
                         ┌─────────┐
                         │ Node E  │
                         │         │
                         └─────────┘
```

## Panel Layouts

### Node Palette Panel
```
┌─────────────────────┐
│ Node Library    [×] │
├─────────────────────┤
│ 🔍 [Search...]      │
├─────────────────────┤
│ 🎲 sampling      ▼  │
│   ├─ KSampler       │
│   └─ KSamplerAdv    │
│                     │
│ 📦 loaders       ▶  │
│                     │
│ 🎨 conditioning  ▼  │
│   ├─ CLIPTextEnc    │
│   └─ CondCombine    │
└─────────────────────┘
```

### Properties Panel
```
┌─────────────────────┐
│ Properties      [×] │
├─────────────────────┤
│ KSampler            │
│ sampling            │
├─────────────────────┤
│ seed *              │
│ [12345]             │
│                     │
│ steps *             │
│ [20]                │
│                     │
│ cfg *               │
│ [7.0]               │
│                     │
│ sampler_name *      │
│ [euler      ▼]      │
├─────────────────────┤
│ OUTPUTS             │
│ ● LATENT            │
└─────────────────────┘
```

### Queue Panel
```
┌─────────────────────┐
│ Queue           [×] │
├─────────────────────┤
│ ▶️ Workflow #3      │
│ [RUNNING]           │
│ Nodes: 5            │
│ Connections: 4      │
│ Time: 12:34:56      │
├─────────────────────┤
│ ✅ Workflow #2      │
│ [COMPLETED]         │
│ Nodes: 3            │
│ Time: 12:34:50      │
├─────────────────────┤
│ ❌ Workflow #1      │
│ [FAILED]            │
│ Error: Missing      │
│ required input      │
└─────────────────────┘
```

## Minimap
```
┌────────────────┐
│ ▪ ▪ ▪          │ ← Nodes as small rectangles
│ ▪ ▪            │
│                │
│     ▪ ▪        │
│     ▪          │
│                │
│ [Viewport]     │ ← Current view rectangle
└────────────────┘
```

## Interaction Flows

### Adding a Node
```
1. User clicks "Nodes" or presses Space
   ┌─────────────┐
   │ Node Palette│
   │ opens       │
   └─────────────┘

2. User searches or browses
   ┌─────────────┐
   │ 🔍 sampler  │
   │ ▼ sampling  │
   │   KSampler  │ ← Click
   └─────────────┘

3. Node appears on canvas
   ┌─────────────┐
   │ KSampler    │
   │ ● inputs    │
   │   outputs ● │
   └─────────────┘
```

### Creating a Connection
```
1. Mouse down on output socket
   ┌─────────┐
   │ Node A  │
   │      ●  │ ← Click and hold
   └─────────┘

2. Drag to create temporary connection
   ┌─────────┐
   │ Node A  │
   │      ●──┼─ ─ ─ ─ → (mouse)
   └─────────┘

3. Release on input socket
   ┌─────────┐         ┌─────────┐
   │ Node A  │         │ Node B  │
   │      ●──┼─────────┤ ●       │
   └─────────┘         └─────────┘
```

### Editing Properties
```
1. Click node to select
   ┌═════════┐
   ║ Node A  ║ ← Selected (blue border)
   ║ ● ●     ║
   ╚═════════╝

2. Properties panel opens
   ┌─────────────┐
   │ Properties  │
   │ Node A      │
   │ ─────────── │
   │ property1   │
   │ [value]     │ ← Edit
   └─────────────┘

3. Changes apply immediately
   ┌═════════┐
   ║ Node A  ║ ← Updated
   ║ ● ●     ║
   ╚═════════╝
```

## Responsive Behavior

### Zoom Levels

**100% (Default)**
```
┌──────────────┐
│ Node Name    │
├──────────────┤
│ ● Input      │
│    Output ●  │
└──────────────┘
```

**50% (Zoomed Out)**
```
┌────────┐
│ Node   │
│ ● ●    │
└────────┘
```

**200% (Zoomed In)**
```
┌────────────────────────┐
│ Node Name              │
├────────────────────────┤
│ ●  Input               │
│                        │
│            Output  ●   │
└────────────────────────┘
```

## Theme Colors

### Background Layers
```
Layer 1 (Canvas):     #1e1e1e  ████████
Layer 2 (Panels):     #2a2a2a  ████████
Layer 3 (Nodes):      #353535  ████████
Layer 4 (Hover):      #404040  ████████
```

### Accent Colors
```
Primary:    #4a90e2  ████████  (Blue)
Success:    #66bb6a  ████████  (Green)
Warning:    #ffa726  ████████  (Orange)
Error:      #ef5350  ████████  (Red)
```

### Text Colors
```
Primary:    #e0e0e0  ████████  (Light Gray)
Secondary:  #b0b0b0  ████████  (Gray)
Disabled:   #707070  ████████  (Dark Gray)
```

## Animation Examples

### Node Pulse (Executing)
```
Frame 1: opacity: 1.0
Frame 2: opacity: 0.7
Frame 3: opacity: 1.0
(Repeats)
```

### Socket Hover
```
Normal:  scale(1.0)
Hover:   scale(1.2) + glow
```

### Connection Draw
```
Start:  path length: 0%
End:    path length: 100%
Duration: 0.3s
```

## Keyboard Shortcuts Visual

```
┌─────────────────────────────────┐
│ Keyboard Shortcuts              │
├─────────────────────────────────┤
│ Space        Toggle Node Palette│
│ Ctrl+S       Save Workflow      │
│ Ctrl+O       Load Workflow      │
│ Delete       Delete Selected    │
│ Shift+Drag   Pan Canvas         │
│ Ctrl+Wheel   Zoom Canvas        │
└─────────────────────────────────┘
```

## Complete Workflow Example

```
┌──────────────┐
│ Checkpoint   │
│ Loader       │
│   MODEL ●────┼────────┐
│   CLIP  ●────┼───┐    │
│   VAE   ●────┼─┐ │    │
└──────────────┘ │ │    │
                 │ │    │
┌──────────────┐ │ │    │    ┌──────────────┐
│ CLIP Text    │ │ │    │    │ Empty Latent │
│ Encode (+)   │ │ │    │    │ Image        │
│ ● CLIP       │ │ │    │    │   LATENT ●───┼──┐
│   COND ●─────┼─┼─┼────┼─┐  └──────────────┘  │
└──────────────┘ │ │    │ │                    │
                 │ │    │ │  ┌──────────────┐  │
┌──────────────┐ │ │    │ │  │ KSampler     │  │
│ CLIP Text    │ │ │    │ │  │ ● MODEL      │  │
│ Encode (-)   │ │ │    │ │  │ ● positive   │  │
│ ● CLIP       │ │ │    │ │  │ ● negative   │  │
│   COND ●─────┼─┼─┼────┼─┼──┤ ● latent     │  │
└──────────────┘ │ │    │ │  │   LATENT ●───┼──┼──┐
                 │ │    │ │  └──────────────┘  │  │
                 │ │    │ └────────────────────┘  │
                 │ │    └─────────────────────────┘
                 │ │
                 │ │    ┌──────────────┐
                 │ │    │ VAE Decode   │
                 │ │    │ ● VAE        │
                 │ │    │ ● samples    │
                 │ └────┤   IMAGE ●────┼──┐
                 │      └──────────────┘  │
                 └──────────────────────────┘
                                         │
                        ┌──────────────┐ │
                        │ Save Image   │ │
                        │ ● images     │ │
                        └──────────────┘
```

This visual reference shows the complete UI structure and interaction patterns of the workflow editor!
