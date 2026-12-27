import json, subprocess, os, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro('kokoro.onnx','voices.bin')
V='af_nicole'
FEEL = {
 'joyful':('Joyful',True,'What made today feel bright? Keep the small details.'),
 'excited':('Excited',True,'What are you looking forward to, and what is one step toward it?'),
 'proud':('Proud',True,'What did you do that the earlier you would be glad about?'),
 'grateful':('Grateful',True,'Who or what helped today, even a little?'),
 'hopeful':('Hopeful',True,'What are you hoping for? Write it as if it already happened.'),
 'calm':('Calm',True,'What helped you feel settled? You may want it again.'),
 'tired':('Tired',False,'What took the most out of you today? What would rest look like?'),
 'numb':('Flat',False,'If the flatness had a shape or a colour, what would it be?'),
 'anxious':('Anxious',False,'What is the worry, in one sentence? Which part is yours to act on?'),
 'angry':('Angry',False,'What mattered to you that felt crossed? Say it plainly in your diary first.'),
 'sad':('Sad',False,'What are you missing, or what did you hope would be different?'),
 'lonely':('Lonely',False,'Who would you want to hear from? What is one small way to reach out?'),
 'overwhelmed':('Overwhelmed',False,'List everything on your mind, then circle just one thing for tomorrow.'),
}
clips = {
 'g_morning':'Good morning. This is Tomorrow FM.',
 'g_afternoon':'Good afternoon. This is Tomorrow FM.',
 'g_evening':'Good evening. This is Tomorrow FM.',
 'g_night':'Good night. This is Tomorrow FM.',
 'g_late':'Still up? This is Tomorrow FM. I will keep you company.',
 'dream':'You wrote down something you want. Nothing to prove today. Just one small step toward it.',
 'breath':'Let us take one slow breath in. And out. Once more. In. And out.',
 'close':'I will stay quiet now. The room is yours.',
}
for i,(lab,pleasant,nudge) in FEEL.items():
    clips['f_'+i] = f'Last time you wrote, you felt {lab.lower()}. ' + ('Hold on to that.' if pleasant else 'Be gentle with that.')
    clips['n_'+i] = nudge
os.makedirs('clips',exist_ok=True)
out={}
for cid,text in clips.items():
    s,sr = k.create(text, voice=V, speed=0.88, lang='en-us')
    sf.write(f'clips/{cid}.wav', s, sr)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'clips/{cid}.wav','-ac','1','-ar','24000','-b:a','40k',f'clips/{cid}.mp3'],check=True)
    out[cid]=text
    print(cid, round(len(s)/sr,1),'s', os.path.getsize(f'clips/{cid}.mp3'),'B', flush=True)
json.dump(out,open('clips/texts.json','w'))
