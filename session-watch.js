(() => {
  async function check(){
    if(document.hidden)return;
    try{
      const response=await fetch('/api/customer/session',{cache:'no-store'});
      if(response.status===401){
        localStorage.removeItem('cloudwiseUserProfile');
        localStorage.removeItem('cloudwiseUsername');
        sessionStorage.clear();
        location.replace('/user-login.html');
      }
    }catch{}
  }
  addEventListener('pageshow',check);
  document.addEventListener('visibilitychange',check);
  setInterval(check,15000);
})();
