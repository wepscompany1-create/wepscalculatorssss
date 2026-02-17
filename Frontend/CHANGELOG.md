# Changelog

All notable changes to the WEPS Calculator project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-06

### Added
- ✨ Initial release of WEPS Calculator
- 🔐 Secure calculator implementation with XSS protection
- ♿ Full accessibility support (WCAG 2.1 Level AA compliant)
- ⌨️ Complete keyboard navigation support
- 🎨 Modern, responsive UI with dark mode support
- 🌐 RTL (Right-to-Left) support for Arabic
- 📱 Mobile-responsive design
- 🔢 Basic calculator operations (add, subtract, multiply, divide)
- 💯 Percentage calculations
- ⌫ Delete and clear functions
- 📜 Operation history display
- 🚀 Built with TypeScript and Vite
- 📝 Comprehensive README with documentation
- ⚡ Optimized build configuration
- 🎯 Error handling for edge cases (division by zero, etc.)
- 🔒 Security best practices implemented
- 🎨 High contrast mode support
- 🦤 Reduced motion support for accessibility

### Security
- ✅ Fixed XSS vulnerabilities by using textContent instead of innerHTML
- ✅ Added rel="noopener noreferrer" to all external links
- ✅ Removed unsafe non-null assertions
- ✅ Input validation for all user inputs
- ✅ Safe DOM manipulation practices

### Performance
- ⚡ Optimized bundle size
- 🚀 Fast development server with hot module replacement
- 📦 Efficient code splitting configuration
- 🎯 Production-optimized builds

### Developer Experience
- 📝 Comprehensive TypeScript configuration
- 🎨 ESLint-ready (can be added)
- 📦 Proper package.json with metadata
- 📄 LICENSE file included
- 🗂️ .editorconfig for consistent code style
- 📁 Well-organized project structure

---

## Future Plans

### [1.1.0] - Planned
- [ ] Scientific calculator functions (sin, cos, tan, etc.)
- [ ] History of calculations
- [ ] Copy result to clipboard
- [ ] Keyboard shortcuts reference modal
- [ ] Theme switcher (light/dark/auto)

### [1.2.0] - Planned
- [ ] Unit conversion features
- [ ] Programmer mode (binary, hex, octal)
- [ ] Local storage for settings
- [ ] PWA support with offline mode
