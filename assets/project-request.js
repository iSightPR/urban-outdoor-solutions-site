const draftKey = 'uos-project-request';

export function validate(request) {
  if (!request.name.trim()) return 'Enter your name.';
  if (request.phone.replace(/\D/g, '').length < 7) return 'Enter a phone number including the area code.';
  if (!request.location.trim()) return 'Enter your project location.';
  if (!request.service) return 'Select a service.';
  if (!request.details.trim()) return 'Tell us about your project.';
}

export async function sendRequest(request, pageUrl) {
  const { name, phone, location, service, details, _honey = '' } = request;
  const prefix = _honey.trim() ? '[bot-trap] ' : '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('https://isight-lead-capture.mickey-1d7.workers.dev/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      redirect: 'error',
      body: JSON.stringify({
        site: 'urbanoutdoorsolutionsfl.com', name: name.trim(), phone: phone.trim(), email: '',
        service, location: location.trim(), pageUrl, _honey,
        message: prefix + details.trim(), details: prefix + 'Project details: ' + details.trim(),
        to: 'mickey@isightpr.com', cc: 'jgmlandscapes97@gmail.com',
        _subject: 'New project request – Urban Outdoor Solutions – ' + name.trim()
      })
    });
    if (!response.ok) return false;
    const result = await response.json();
    return result?.ok === true && result?.stored === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function saveDraft(form) {
  const request = Object.fromEntries(new FormData(form));
  try { sessionStorage.setItem(draftKey, JSON.stringify(request)); } catch {}
  return request;
}

// The mirrored site's entry module supplies its existing React runtime.
export function projectForm(React, { jsx, jsxs }, Arrow) {
  return function ProjectRequest({ services }) {
    const id = React.useId();
    const form = React.useRef(null);
    const notice = React.useRef(null);
    const pending = React.useRef(false);
    const [disabled, setDisabled] = React.useState(true);
    const [feedback, setFeedback] = React.useState(null);

    React.useEffect(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(draftKey));
        for (const field of form.current.elements) {
          if (field.name && typeof saved?.[field.name] === 'string') field.value = saved[field.name];
        }
      } catch {}
      setDisabled(false);
    }, []);

    React.useEffect(() => {
      if (feedback) {
        notice.current.focus({ preventScroll: true });
        notice.current.scrollIntoView({ block: 'center' });
      }
    }, [feedback]);

    async function submit(event) {
      event.preventDefault();
      if (disabled || pending.current) return;
      const target = event.currentTarget;
      const request = saveDraft(target);
      const error = validate(request);
      if (error || !target.checkValidity()) {
        setFeedback({ error: error || 'Check the required fields.' });
        return;
      }
      pending.current = true;
      setDisabled(true);
      setFeedback(null);
      try {
        if (!await sendRequest(request, window.location.href)) throw new Error('Save unconfirmed');
        target.reset();
        try { sessionStorage.removeItem(draftKey); } catch {}
        setFeedback({ success: true });
      } catch {
        setFeedback({ error: 'We couldn’t confirm your request was saved. Please try again.' });
      } finally {
        pending.current = false;
        setDisabled(false);
      }
    }

    function field(label, name, tag, props) {
      const fieldId = id + '-' + name;
      return jsxs('label', { htmlFor: fieldId, children: [
        label, jsx(tag, { disabled, id: fieldId, name, required: true, ...props })
      ] });
    }

    return jsx('div', { className: 'prospect-brief ', children: jsxs('form', {
      ref: form, method: 'post', noValidate: true, onSubmit: submit,
      onChange: event => {
        if (disabled) return;
        saveDraft(event.currentTarget);
        setFeedback(null);
      },
      children: [
        jsx('noscript', { children: jsx('p', { children: 'Enable JavaScript to send your project request.' }) }),
        jsxs('div', { className: 'prospect-brief-pair', children: [
          field('Your name', 'name', 'input', { autoComplete: 'name', maxLength: 100 }),
          field('Phone number', 'phone', 'input', { type: 'tel', autoComplete: 'tel', maxLength: 60 })
        ] }),
        field('Project location', 'location', 'input', { autoComplete: 'street-address', maxLength: 200 }),
        field('What can we help with?', 'service', 'select', { defaultValue: '', children: [
          jsx('option', { value: '', disabled: true, children: 'Select a service' }, ''),
          ...services.concat('Discuss my project').map(value => jsx('option', { value, children: value }, value))
        ] }),
        field('Tell us about your project', 'details', 'textarea', {
          rows: 4, maxLength: 1500, placeholder: 'The space, what you need and your preferred timing.'
        }),
        jsxs('button', { disabled, className: 'prospect-brief-primary', type: 'submit', children: [
          pending.current ? 'Sending… ' : 'Send project request ', jsx(Arrow, { size: 17, 'aria-hidden': 'true' })
        ] }),
        feedback && jsx('div', {
          ref: notice, tabIndex: -1, className: 'uos-request-result', role: feedback.success ? 'status' : 'alert',
          children: feedback.success ? 'Thank you! Your project request has been saved.' : [
            feedback.error, ' Your answers are still here. ',
            jsx('a', { href: 'tel:+19415804949', children: 'Call 941-580-4949' }, 'call')
          ]
        })
      ]
    }) });
  };
}
