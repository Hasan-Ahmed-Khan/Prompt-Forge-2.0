# Build Resources

This directory contains resources needed for building installers.

## Required Files

### Icons

- **icon.ico** - Windows icon (256x256, 128x128, 64x64, 48x48, 32x32, 16x16)
- **icon.icns** - macOS icon (1024x1024, 512x512, 256x256, 128x128, 64x64, 32x32, 16x16)
- **icons/** - Linux icon set (16x16, 32x32, 48x48, 64x64, 128x128, 256x256, 512x512)

### Certificates (for code signing)

- **embedded.provisionprofile** - macOS provisioning profile (optional)
- **certificate.p12** - Code signing certificate (optional)

## Generating Icons

You can use tools like:
- **Windows**: Use an online ICO converter or ImageMagick
- **macOS**: Use `iconutil` or `sips`
- **Linux**: Use ImageMagick or GIMP

### Example with ImageMagick:

```bash
# Create Windows ICO
convert icon.png -define icon:auto-resize=256,128,64,48,32,16 icon.ico

# Create macOS ICNS
mkdir icon.iconset
sips -z 16 16     icon.png --out icon.iconset/icon_16x16.png
sips -z 32 32     icon.png --out icon.iconset/icon_16x16@2x.png
sips -z 32 32     icon.png --out icon.iconset/icon_32x32.png
sips -z 64 64     icon.png --out icon.iconset/icon_32x32@2x.png
sips -z 128 128   icon.png --out icon.iconset/icon_128x128.png
sips -z 256 256   icon.png --out icon.iconset/icon_128x128@2x.png
sips -z 256 256   icon.png --out icon.iconset/icon_256x256.png
sips -z 512 512   icon.png --out icon.iconset/icon_256x256@2x.png
sips -z 512 512   icon.png --out icon.iconset/icon_512x512.png
sips -z 1024 1024 icon.png --out icon.iconset/icon_512x512@2x.png
iconutil -c icns icon.iconset

# Create Linux icons
mkdir -p icons
for size in 16 32 48 64 128 256 512; do
  convert icon.png -resize ${size}x${size} icons/${size}x${size}.png
done
```

## Code Signing

### Windows

1. Obtain a code signing certificate from a trusted CA
2. Use `signtool` or configure electron-builder with certificate details

### macOS

1. Enroll in Apple Developer Program
2. Create certificates in Xcode or Apple Developer portal
3. Export provisioning profile
4. Configure electron-builder with certificate details

### Linux

Linux packages typically don't require code signing, but you can use GPG signatures for repositories.
