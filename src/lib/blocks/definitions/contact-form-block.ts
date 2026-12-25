import { registerBlock } from '../registry';

registerBlock({
  type: 'ContactFormBlock',
  name: 'Contact Form',
  category: 'Email',
  icon: 'fa-envelope-open',
  description: 'Complete contact form with name, email and message. Sends email notifications to the administrator.',
  // Only these three fields are actually read by ContactFormBlock.tsx — the form's
  // name/email/message inputs and button styling are fixed, not configurable.
  fields: {
    Title: { type: 'string', title: 'Form Title', defaultValue: 'Contact Us' },
    RecipientEmail: { type: 'string', title: 'Recipient Email', placeholder: 'admin@yoursite.com' },
    ButtonText: { type: 'string', title: 'Button Text', defaultValue: 'Send Message' },
  },
});
