
Database needs {
    profile {
        id
        Username unique
        password
        desc
        super optional: profile background pic
        Profile pic?
        chatprofiles
        messages
        last request to server: timestamp
    }
    
    conversation {
        id
        chatProfiles
        messages
       
       
    }
    <!-- ChatProffiles being by user will allow me to have an easier time making an unread count. -->
    chatProfile {
        profile
        conversations
         last accesed: timestamp
          unread {
            count of messages that have been sent since last access.
            if more than 50 unread, just put 50+?
        }
    }
    messages {
        id
        from: user,
        conversation
        text content
        timestamp
    }
}

Routes {
    index: {
        post login 
        post create account
    }
    home (id through jwt) {
        get list of conversations by user
        get conversation and messages,
        post conversation:otherUserId
        /:conversation {
            get 50 messages {
                /conversation/query=skip=50 {
                    skip 50 more if max
                }
            }
            post message
        }
    }
    users {
        get user by username
        update user
        get users online

    }
    online status currently includes the current user.  This may need to be changed
}
Potentially more {
    delete users,
    messages,
    Chat participants,
    Default user for deleted chat messages.
    Deleting a profile shouldnt delete group conversations but simply remove them from the group

}
frontend needs {
    if user scrolls up adding old messages on top of messages already loaded but also being able to add new messages to bottom of screen.
    maybe refreshing requests every 10 or so minutes?

    Skip was added to get all conversations, so infinite scrolling will need to be implemented or the skip removed
}