/* Lets phones install Our Gig Guide as an app. It stores nothing: every request goes to the network and checks for a newer copy, so updates show straight away. */
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){var r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin||r.headers.has('range')||/\.mp4$/.test(new URL(r.url).pathname))return;e.respondWith(fetch(r.url,{cache:'no-cache',credentials:'same-origin'}).catch(function(){return fetch(r)}))});
