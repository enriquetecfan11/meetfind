import i18n from '../src/i18n';

// The app defaults to Spanish; existing tests assert the English copy.
await i18n.changeLanguage('en');
