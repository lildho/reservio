---
name: Reservio Clean Workspace
colors:
  surface: '#FFFFFF'
  surface-dim: '#d3daef'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f3ff'
  surface-container: '#e9edff'
  surface-container-high: '#e1e8fd'
  surface-container-highest: '#dce2f7'
  on-surface: '#141b2b'
  on-surface-variant: '#434655'
  inverse-surface: '#293040'
  inverse-on-surface: '#edf0ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#505f76'
  on-secondary: '#ffffff'
  secondary-container: '#d0e1fb'
  on-secondary-container: '#54647a'
  tertiary: '#943700'
  on-tertiary: '#ffffff'
  tertiary-container: '#bc4800'
  on-tertiary-container: '#ffede6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#d3e4fe'
  secondary-fixed-dim: '#b7c8e1'
  on-secondary-fixed: '#0b1c30'
  on-secondary-fixed-variant: '#38485d'
  tertiary-fixed: '#ffdbcd'
  tertiary-fixed-dim: '#ffb596'
  on-tertiary-fixed: '#360f00'
  on-tertiary-fixed-variant: '#7d2d00'
  background: '#f9f9ff'
  on-background: '#141b2b'
  surface-variant: '#dce2f7'
  app-bg: '#F8FAFC'
  border: '#E5E7EB'
  text-primary: '#111827'
  text-secondary: '#64748B'
  status-success: '#16A34A'
  status-warning: '#D97706'
  status-danger: '#DC2626'
  status-neutral: '#64748B'
typography:
  display:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
  headline-lg:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

# Reservio — Design System

> Visual source of truth for Reservio mockup. Calm, clear, dependable, organized, thoughtful, and quietly premium Apple-inspired productivity design.

## 1. Product Context
- **Product:** Reservio — Room & Facility Booking Management System.
- **Roles:** `User` and `Admin`.
- **UI Language:** Bahasa Indonesia.
- **Timezone:** Asia/Jakarta (WIB), 24-hour format, `DD MMM YYYY`.
- **Platform:** Responsive web application (Desktop first 1440px).

## 2. Design Tokens
- Brand / Primary: `#2563EB`
- App Background: `#F8FAFC`
- Surface: `#FFFFFF`
- Primary Text: `#111827`
- Secondary Text: `#64748B`
- Border: `#E5E7EB`
- Success: `#16A34A`
- Warning: `#D97706`
- Danger: `#DC2626`
- Neutral Status: `#64748B`

## 3. Typography & Shapes
- Font: Inter, sans-serif
- Radius: Inputs/Buttons 10-12px, Cards/Modals 14-16px, Badges full rounded (9999px)
- Border: 1px solid #E5E7EB
- Shadows: Subtle, soft elevation (0 1px 3px rgba(0,0,0,0.05), 0 4px 6px -1px rgba(0,0,0,0.03))

## 4. Status Mapping (Bahasa Indonesia)
- pending: Menunggu Persetujuan (Amber / Warning)
- approved: Disetujui (Green / Success)
- rejected: Ditolak (Red / Danger)
- cancelled: Dibatalkan (Neutral Gray)
