'use strict';
// Same origin as stable Pages, but writes must never touch stable saves.
const coopStorage={
 getItem(key){return localStorage.getItem('perf8:'+key);},
 setItem(key,value){localStorage.setItem('perf8:'+key,value);},
 removeItem(key){localStorage.removeItem('perf8:'+key);}
};
