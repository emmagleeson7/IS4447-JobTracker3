import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { FormField } from '../components/FormField';

describe('FormField', () => {
  it('renders the label text', () => {
    render(
      <FormField
        label="Company Name"
        placeholder="e.g. Google"
        value=""
        onChangeText={() => {}}
      />
    );
    expect(screen.getByText('Company Name')).toBeTruthy();
  });

  it('renders the placeholder on the TextInput', () => {
    render(
      <FormField
        label="Role"
        placeholder="e.g. Software Engineer"
        value=""
        onChangeText={() => {}}
      />
    );
    expect(screen.getByPlaceholderText('e.g. Software Engineer')).toBeTruthy();
  });

  it('fires onChangeText with the typed value', () => {
    const onChangeText = jest.fn();
    render(
      <FormField
        label="Company"
        placeholder="Enter company"
        value=""
        onChangeText={onChangeText}
      />
    );
    const input = screen.getByPlaceholderText('Enter company');
    fireEvent.changeText(input, 'Stripe');
    expect(onChangeText).toHaveBeenCalledWith('Stripe');
    expect(onChangeText).toHaveBeenCalledTimes(1);
  });

  it('renders an error message when error prop is provided', () => {
    render(
      <FormField
        label="Username"
        placeholder="Enter username"
        value=""
        onChangeText={() => {}}
        error="Username is required."
      />
    );
    expect(screen.getByText('Username is required.')).toBeTruthy();
  });

  it('does NOT render an error element when error prop is absent', () => {
    render(
      <FormField
        label="Username"
        placeholder="Enter username"
        value=""
        onChangeText={() => {}}
      />
    );
    expect(screen.queryByText(/required/i)).toBeNull();
  });
});
