import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { formatPrice, formatDate, statusColor, getErrorMessage, truncate } from '../utils/helpers';

// ---- Unit tests for helper utilities ----
describe('formatPrice', () => {
  it('formats a number as USD currency', () => {
    expect(formatPrice(19.99)).toBe('$19.99');
  });
  it('handles zero', () => {
    expect(formatPrice(0)).toBe('$0.00');
  });
  it('handles large numbers', () => {
    expect(formatPrice(1000)).toBe('$1,000.00');
  });
});

describe('getErrorMessage', () => {
  it('extracts response message', () => {
    const err = { response: { data: { message: 'Not found' } } };
    expect(getErrorMessage(err)).toBe('Not found');
  });
  it('falls back to err.message', () => {
    const err = { message: 'Network error' };
    expect(getErrorMessage(err)).toBe('Network error');
  });
  it('falls back to default message', () => {
    expect(getErrorMessage(null)).toBe('Something went wrong. Please try again.');
  });
});

describe('truncate', () => {
  it('truncates long strings', () => {
    const s = 'a'.repeat(100);
    expect(truncate(s, 80)).toHaveLength(81); // 80 + ellipsis
  });
  it('does not truncate short strings', () => {
    expect(truncate('hello', 80)).toBe('hello');
  });
});

describe('statusColor', () => {
  it('maps known statuses', () => {
    expect(statusColor('pending')).toBe('badge-warning');
    expect(statusColor('delivered')).toBe('badge-success');
    expect(statusColor('cancelled')).toBe('badge-danger');
  });
  it('falls back to badge-gray for unknown status', () => {
    expect(statusColor('unknown')).toBe('badge-gray');
  });
});
