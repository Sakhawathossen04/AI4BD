function initPartnership(cfg) {
  const role=document.querySelector('#partner-role');
  if(role){const roles={investor:'VC / Angel Investor',academic:'Academic Partner',mentor:'Industry Practitioner / Mentor',student:'Student Inquirer'};const value=roles[new URLSearchParams(location.search).get('role')];if(value)role.value=value;}
}
