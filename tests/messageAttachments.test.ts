import { expect, test } from 'bun:test'
import { messageAttachments } from '../src/lib/messageAttachments'
test('attachment presentation shows names while keeping paths out of displayed text', () => {
  expect(messageAttachments('Review this\n\nAttached files:\n/mnt/c/Users/Jorge/image.png')).toMatchObject({text:'Review this',names:['image.png']})
  expect(messageAttachments('Review\n\nAttached files:\n/workspace/attachments/photo.jpg')).toMatchObject({text:'Review',names:['photo.jpg']})
})
test('ordinary message text is preserved', () => {
  expect(messageAttachments('Example\n\nAttached files:\nthis is not a path')).toMatchObject({text:'Example\n\nAttached files:\nthis is not a path',names:[]})
})
test('numbered image associations remain hidden in the message display', () => {
  expect(messageAttachments('Look at [Image 2]\n\nAttached files:\n[Image 2]\t/workspace/attachments/image.png')).toEqual({text:'Look at [Image 2]',names:['image.png'],entries:[{path:'/workspace/attachments/image.png',name:'image.png',label:'[Image 2]'}]})
})
