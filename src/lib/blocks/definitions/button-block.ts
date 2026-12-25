import { registerBlock } from '../registry';

// Unified button — replaces ButtonLinkBlock + EmailButtonBlock
registerBlock({
  type: 'ButtonBlock',
  name: 'Button',
  category: 'Interactive',
  icon: 'fa-link',
  description: 'Versatile button: URL link, mailto, tel, or in-page anchor. Replaces Button Link and Email Button.',
  fields: {
    Label: { type: 'string', title: 'Button Label', placeholder: 'Click here', defaultValue: 'Click here' },
    Type: {
      type: 'select', title: 'Action Type',
      options: [
        { value: 'url', label: 'URL / Page link' },
        { value: 'anchor', label: 'Anchor (#section)' },
        { value: 'mailto', label: 'Email address' },
        { value: 'tel', label: 'Phone number' },
      ],
      defaultValue: 'url',
    },
    Value: { type: 'string', title: 'Value (URL / email / phone / anchor id)', placeholder: 'https://... or hello@example.com or #section' },
    Subject: { type: 'string', title: 'Email Subject (mailto only)', placeholder: 'Ex: Inquiry from website' },
    Body: { type: 'textarea', title: 'Email Body (mailto only)', placeholder: 'Ex: Hello, I would like to...' },
    NewTab: {
      type: 'select', title: 'Open in New Tab (URL only)',
      options: [{ value: 'false', label: 'No' }, { value: 'true', label: 'Yes' }],
      defaultValue: 'false',
    },
    BackgroundColor: { type: 'color', title: 'Background Color', defaultValue: '#10b981' },
    HoverColor: { type: 'color', title: 'Hover Color', defaultValue: '#059669' },
    TextColor: { type: 'color', title: 'Text Color', defaultValue: '#ffffff' },
    BorderRadius: { type: 'string', title: 'Border Radius', placeholder: 'Ex: 8px, 9999px', defaultValue: '8px' },
    Border: { type: 'string', title: 'Border', placeholder: 'Ex: 2px solid #000' },
    Width: { type: 'string', title: 'Width', placeholder: 'Ex: 200px, auto, 100%', defaultValue: 'auto' },
    Padding: { type: 'string', title: 'Padding', placeholder: 'Ex: 12px 24px', defaultValue: '12px 24px' },
    Position: {
      type: 'select', title: 'Alignment',
      options: [
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
        { value: 'right', label: 'Right' },
      ],
      defaultValue: 'center',
    },
  },
});
