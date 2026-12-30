import {NAME} from './name.mjs'

/** The password reset and email check messages: plain text, and the same words under the logo. */
export function accountEmail(origin, token, verify) {
 const subject = verify ? `Verify your ${NAME.en} email` : `${NAME.en} password reset`
 const words = verify ? 'Confirm your email within 20 minutes.' : 'Choose a new password within 20 minutes. If you did not request this, ignore this email.'
 const link = origin + (verify ? '/#verify-email/' : '/#reset/') + token
 const html = `<div style="max-width:480px;margin:0 auto;padding:24px;font:16px/1.5 Arial,sans-serif;color:#172c56">
<img src="${origin}/logo-email.png" width="228" height="50" alt="${NAME.en}" style="display:block;margin-bottom:24px">
<p>${words}</p>
<p style="margin:24px 0"><a href="${link}" style="display:inline-block;padding:12px 24px;border-radius:12px;background:#233d78;color:#ffffff;font-weight:bold;text-decoration:none">${verify ? 'Confirm email' : 'Choose a new password'}</a></p>
<p style="font-size:13px;color:#455568">Or open this link: <a href="${link}" style="color:#006e61">${link}</a></p>
</div>`
 return {subject, text: words + '\n' + link, html}
}
