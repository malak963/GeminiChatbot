const promptForm = document.querySelector(".prompt-form");
const promptInput = document.querySelector(".prompt-input");
const chatsContainer = document.querySelector(".chats-container");
const container = document.querySelector(".container");
const fileInput = document.querySelector("#file-input");
const fileUploadWrapper = promptForm.querySelector(".file-upload-wrapper");
const themeToggle = document.querySelector("#theme-toggle-btn");

const API_KEY="AIzaSyBUp5p4EKTv7sRYJkl8O4qsEMl1bnujgu8"
console.log(`GET https://generativelanguage.googleapis.com/v1/models?key=${API_KEY}`);
let userData = {message: "" , file:{}};
let typingInterval , controller ;
const chatHistory = [];
const createMsgElement = (content, ...classes)=>{
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("message",...classes);
    msgDiv.innerHTML = content;
    return msgDiv;
}

const scrollToBottom = ()=>{
    container.scrollTo({top:container.scrollHeight , behavior:"smooth"});
}

const typingEffect = (text,textElement,botMsgDiv)=>{
    textElement.textContent = "";
    const words = text.split(" ");
    let index = 0;
    typingInterval = setInterval(() => {
        if(index < words.length){
            textElement.textContent+=(index===0 ? "" : " ") + words[index];
            index++;

            scrollToBottom();
        }else{
            clearInterval(typingInterval);
            botMsgDiv.classList.remove("loading");
           document.body.classList.remove("bot-responding");
        }
    }, 100);
}


const generateResponse = async(botMsgDiv)=>{
    const textElement = botMsgDiv.querySelector(".message-text");
    controller =new AbortController()
    chatHistory.push({role: "user", parts: [{text: userData.message}, ...(userData.file.data ? [{inline_data:(({fileName,isImage ,...rest})=>rest)(userData.file)}]:[])]});
    try{
        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
               contents: chatHistory,
            }),
            signal : controller.signal
        });
     const data = await response.json();
     console.log(data);
     if(!response.ok) throw new Error(data.error.message);
     const responseText = data.candidates[0].content.parts[0].text.replace(/\*\*([^*]+)\*\*/g, "$1").trim();
     typingEffect(responseText, textElement, botMsgDiv);
     chatHistory.push({role: "model", parts: [{text: responseText}]});

    }catch(error){
        textElement.style.color = "#d62939"
        textElement.textContent = error.name === "AbortError" ? "Response generation stopped" : error.message;
        botMsgDiv.classList.remove("loading");
        document.body.classList.remove("bot-responding");
    }finally{
        userData.file = {};
    }
}
promptForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const userMessage = promptInput.value.trim();
    if (!userMessage || document.body.classList.contains("bot-responding")) return;
    const userMsgHTML = `
    <p class="message-text"></p>
    ${userData.file.data ? (userData.file.isImage ? `<img src="data:${userData.file.mime_type};base64,${userData.file.data}" class="img-attachment"/>` :  `<p class="file-attachment"><span class="material-symbols-rounded">description</span>${userData.file.fileName}</p>`) : ""}`;
    const userMsgDiv= createMsgElement(userMsgHTML,"user-message");
    userMsgDiv.querySelector(".message-text").textContent = userMessage;
    chatsContainer.appendChild(userMsgDiv);
    promptInput.value = "";
    userData.message = userMessage;
    document.body.classList.add("bot-responding","chats-active");
    fileUploadWrapper.classList.remove("active","img-attached","file-attached");

    scrollToBottom();
    setTimeout(() => {
        const botMsgHTML = ` <img src="gemini-chatbot-logo.svg" alt="Gemini" class="avatar">
    <p class="message-text">just a sec..</p>`;
    const botMsgDiv= createMsgElement(botMsgHTML,"bot-message" ,"loading");
    botMsgDiv.querySelector(".message-text").textContent = "just a sec..";
    chatsContainer.appendChild(botMsgDiv);
    scrollToBottom();
    generateResponse(botMsgDiv);
    }, 600);
});
fileInput.addEventListener("change",()=>{
    const file = fileInput.files[0];
    if(!file) return;
    const isImage= file.type.startsWith("image/");
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.addEventListener("load",(e)=>{
          fileInput.value ="";
          const base64String = e.target.result.split(",")[1];
          fileUploadWrapper.classList.add("active" , isImage ? "img-attached" : "file-attached");
          fileUploadWrapper.querySelector(".file-preview").src = e.target.result;
          userData.file ={fileName:file.name , data:base64String , mime_type:file.type , isImage};
        })
    
})
document.querySelector("#cancel-file-btn").addEventListener("click",()=>{
   userData.file = {};
    fileUploadWrapper.classList.remove("active","img-attached","file-attached");
})
document.querySelector("#stop-prompt-btn").addEventListener("click",()=>{
   userData.file = {};
   controller?.abort();
   clearInterval(typingInterval);
    chatsContainer.querySelector(".bot-message.loading").classList.remove("loading");
    document.body.classList.remove("bot-responding");
})
document.querySelectorAll(".suggestions-item") .forEach(item => {
    item.addEventListener("click",()=>{
        promptInput.value = item.querySelector(".text").textContent
        promptForm.dispatchEvent(new Event("submit"))
    })
});

document.addEventListener("click" , ({target})=>{
    const wrapper = document.querySelector(".prompt-wrapper")
    const shouldHide = target.classList.contains("prompt-input")||(wrapper.classList.contains("hide-controls")&&(target.id === "add-file-btn" || target.id === "stop-prompt-btn" ));
    wrapper.classList.toggle("hide-controls", shouldHide)
})

document.querySelector("#delete-chats-btn").addEventListener("click",()=>{
   chatHistory.length=0
   chatsContainer.innerHTML=""
   document.body.classList.remove("bot-responding","chats-active");
})
themeToggle.addEventListener("click" ,()=>{
   const isLight=document.body.classList.toggle("light-theme")
   localStorage.setItem("themeColor",isLight ? "light_mode" : "dark_mode")
   themeToggle.textContent= isLight ? "dark_mode" : "light_mode"
})
   const isLight=localStorage.getItem("themeColor")=== "light_mode" 
   document.body.classList.toggle("light-theme" , isLight)
   themeToggle.textContent= isLight ? "dark_mode" : "light_mode"

promptForm.querySelector("#add-file-btn").addEventListener("click",()=>{
    fileInput.click();
})