# Contributing to Astr0rac1e

Thank you for your interest in contributing to Astr0rac1e! This document provides guidelines and instructions for contributing.

## 🤝 Ways to Contribute

1. **Report Bugs** - Found an issue? Let us know!
2. **Suggest Features** - Have an idea? Share it!
3. **Improve Documentation** - Help others understand the project
4. **Submit Code** - Bug fixes, features, and improvements
5. **Improve Tests** - Increase code coverage
6. **Optimize Performance** - Make it faster!

---

## 🐛 Reporting Issues

### Before You Report
- Search existing issues to avoid duplicates
- Check if the issue is in a dependency (external library)
- Test with the latest version from `main` branch

### How to Report
Create an issue with:
1. **Title**: Clear, concise description
2. **Description**: What happened vs. what was expected
3. **Steps to Reproduce**: How to recreate the issue
4. **Environment**: OS, Node version, browser, etc.
5. **Screenshots**: If applicable
6. **Error Logs**: Full error messages

**Example:**
```
Title: Moon phase calculation off by 1 day

Description:
The moon phase shows "Waxing Gibbous" but according to TimeandDate.com 
it should be "First Quarter"

Steps to Reproduce:
1. Open the app on March 10, 2026
2. Check the moon phase display
3. Compare with https://www.timeanddate.com/moon/phases

Expected: First Quarter
Actual: Waxing Gibbous

Environment:
- macOS 13.2
- Chrome 112
- Node 18.14
```

---

## 💡 Suggesting Features

Before suggesting, check:
- Is there an existing issue for this?
- Is it aligned with the project's goals?
- Could it be done as a separate plugin/fork?

Create a feature request with:
1. **Title**: Feature name
2. **Problem**: What problem does it solve?
3. **Proposed Solution**: How would it work?
4. **Alternatives**: Other solutions considered
5. **Impact**: Who benefits? How?

**Example:**
```
Title: Add Discord webhook for signal notifications

Problem:
Users want to be notified of new trading signals in real-time 
without constantly checking the app.

Proposed Solution:
1. Add Discord webhook URL to user settings
2. When a new signal is generated, send POST to webhook
3. Message format: emoji + signal type + confidence

Alternative Solutions:
- Email notifications (more complex setup)
- SMS (requires paid service)
- Twitter posting (privacy concern)

Impact:
- Traders can react faster to signals
- No need to monitor app 24/7
```

---

## 🔀 Making Code Changes

### Setup Development Environment

1. **Fork the repository**
   ```bash
   # On GitHub, click "Fork"
   ```

2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/Astr0rac1e.git
   cd Astr0rac1e
   ```

3. **Add upstream remote**
   ```bash
   git remote add upstream https://github.com/jagodallagnol/Astr0rac1e.git
   ```

4. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   # or for bug fixes
   git checkout -b fix/your-bug-fix
   ```

5. **Install dependencies**
   ```bash
   npm install
   ```

6. **Start development**
   ```bash
   npm run dev
   ```

### Branch Naming Convention

- `feature/add-bitcoin-signals` - New features
- `fix/moon-phase-calculation` - Bug fixes
- `docs/deployment-guide` - Documentation
- `refactor/simplify-ui` - Code refactoring
- `test/add-signal-tests` - Tests

### Code Style Guide

#### JavaScript
```javascript
// ✅ Good
function calculateMoonPhase(date) {
  const jd = calculateJulianDay(date);
  const phase = computePhase(jd);
  return formatPhaseData(phase);
}

// ❌ Avoid
function calcMoonPhase(d) {
  let j = d.getTime() / 86400000 + 2440587.5;
  // ... calculations
  return { /* ... */ };
}
```

- Use descriptive variable names
- Add comments for complex logic
- Use const/let (not var)
- Use arrow functions when appropriate
- Max line length: 100 characters (except URLs)

#### CSS
```css
/* ✅ Good */
.signal-card {
  border: 2px solid var(--lime);
  padding: var(--spacing-md);
  box-shadow: var(--glow);
}

/* ❌ Avoid */
.sig-card {
  border: 2px solid #ccff00;
  padding: 12px;
  box-shadow: 0 0 10px rgba(204, 255, 0, 0.4);
}
```

- Use CSS variables for colors
- Use semantic class names
- Follow BEM convention for complex components

#### Commits
```bash
# ✅ Good
git commit -m "Add Bitcoin support to signal generation"
git commit -m "Fix moon phase calculation off-by-one error"
git commit -m "Improve API response time by 30%"

# ❌ Avoid
git commit -m "fixed stuff"
git commit -m "WIP"
git commit -m "asdfgh"
```

- Write clear, present-tense commit messages
- Reference issues when relevant: `Fix #123`
- One logical change per commit

### Testing

Before submitting:

1. **Test locally**
   ```bash
   npm run dev
   # Test in browser
   ```

2. **Manual testing checklist**
   - [ ] Frontend loads without errors
   - [ ] Moon phase calculates correctly
   - [ ] Signals generate with reasonable confidence
   - [ ] Wallet connection works
   - [ ] Xaman signing request works
   - [ ] Responsive on mobile/tablet

3. **Check functions locally**
   ```bash
   curl http://localhost:8888/.netlify/functions/astro
   ```

---

## 📋 Submitting a Pull Request

### Before You Submit

1. **Update from upstream**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Resolve conflicts** (if any)
   ```bash
   git status
   # Fix conflicts manually
   git add .
   git rebase --continue
   ```

3. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

### PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Performance improvement
- [ ] Code refactoring

## Related Issue
Closes #123

## Testing
- [ ] Tested locally
- [ ] No console errors
- [ ] Mobile responsive tested

## Checklist
- [ ] Code follows style guide
- [ ] Documentation updated
- [ ] No new warnings generated
- [ ] Changes are well-commented

## Screenshots (if applicable)
Include before/after screenshots for UI changes
```

### What Happens Next

1. Automated tests run (when we add them)
2. Maintainers review your code
3. We may request changes
4. Once approved, your PR is merged!

---

## 📖 Documentation Contribution

Help improve our docs!

### Docs Structure
- `README.md` - Project overview
- `SETUP.md` - Local development setup
- `DEPLOYMENT.md` - Deployment guide
- `ROADMAP.md` - Feature roadmap
- `CONTRIBUTING.md` - This file

### How to Improve Docs

1. Create a branch: `docs/improve-setup-guide`
2. Edit the relevant `.md` file
3. Preview markdown rendering
4. Submit PR with clear description

### Style Guide for Docs
- Use clear, beginner-friendly language
- Include code examples
- Add table of contents for long docs
- Use consistent formatting
- Include external resource links

---

## 🎯 Project Goals

When contributing, keep these in mind:

- **Simplicity**: Keep code understandable
- **Security**: Never commit secrets
- **Performance**: Aim for < 200ms response time
- **Accessibility**: Support keyboard navigation
- **Compatibility**: Support modern browsers

---

## 📞 Getting Help

- **Questions?** Open a Discussion on GitHub
- **Need guidance?** Comment on the issue
- **Stuck?** Ask in a PR comment
- **Urgent?** Email: jagodallagnol@github.com

---

## 🙏 Recognition

Contributors will be:
- Listed in README.md
- Credited in commit messages
- Thanked in release notes

---

## 📜 License

By contributing, you agree that your contributions will be licensed under the same license as the project (Private/Contact for licensing).

---

## Code of Conduct

### We Expect
- ✅ Respectful communication
- ✅ Constructive feedback
- ✅ Patience with newcomers
- ✅ Openness to different ideas

### We Don't Tolerate
- ❌ Harassment or discrimination
- ❌ Insults or personal attacks
- ❌ Spam or promotion
- ❌ Revealing others' private information

---

## Questions?

- Check [FAQ](./README.md#-faqs)
- Search existing GitHub Issues
- Open a new Issue with tag `[QUESTION]`

**Happy contributing! 🚀**
